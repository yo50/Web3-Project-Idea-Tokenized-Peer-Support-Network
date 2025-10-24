;; PolicyManager.clar

(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-POLICY u101)
(define-constant ERR-ALREADY-ACTIVE u102)
(define-constant ERR-INVALID-AMOUNT u103)
(define-constant ERR-POLICY-EXPIRED u104)
(define-constant ERR-INVALID-COVERAGE u105)
(define-constant ERR-INVALID-DURATION u106)
(define-constant ERR-INSUFFICIENT-FUNDS u107)
(define-constant ERR-POLICY-NOT-FOUND u108)
(define-constant ERR-FARMER-NOT-REGISTERED u109)

(define-data-var policy-counter uint u0)
(define-data-var premium-fee-rate uint u1000)
(define-data-var max-coverage-amount uint u1000000)
(define-data-var authority-contract (optional principal) none)

(define-map policies
  { policy-id: uint }
  {
    farmer: principal,
    coverage-type: (string-ascii 50),
    premium: uint,
    coverage-amount: uint,
    status: (string-ascii 20),
    created-at: uint,
    expiry: uint,
    claim-submitted: bool
  }
)

(define-map policy-funds
  { policy-id: uint }
  { balance: uint }
)

(define-read-only (get-policy (policy-id uint))
  (map-get? policies { policy-id: policy-id })
)

(define-read-only (get-policy-funds (policy-id uint))
  (map-get? policy-funds { policy-id: policy-id })
)

(define-read-only (get-policy-counter)
  (ok (var-get policy-counter))
)

(define-private (validate-coverage-type (coverage-type (string-ascii 50)))
  (if (or (is-eq coverage-type "drought") (is-eq coverage-type "flood") (is-eq coverage-type "pest"))
      (ok true)
      (err ERR-INVALID-COVERAGE))
)

(define-private (validate-amount (amount uint))
  (if (> amount u0)
      (ok true)
      (err ERR-INVALID-AMOUNT))
)

(define-private (validate-duration (duration uint))
  (if (> duration u0)
      (ok true)
      (err ERR-INVALID-DURATION))
)

(define-private (validate-principal (p principal))
  (if (not (is-eq p 'SP000000000000000000002Q6VF78))
      (ok true)
      (err ERR-NOT-AUTHORIZED))
)

(define-public (set-authority-contract (contract-principal principal))
  (begin
    (try! (validate-principal contract-principal))
    (asserts! (is-none (var-get authority-contract)) (err ERR-NOT-AUTHORIZED))
    (var-set authority-contract (some contract-principal))
    (ok true)
  )
)

(define-public (set-premium-fee-rate (new-rate uint))
  (begin
    (asserts! (> new-rate u0) (err ERR-INVALID-AMOUNT))
    (asserts! (is-some (var-get authority-contract)) (err ERR-NOT-AUTHORIZED))
    (var-set premium-fee-rate new-rate)
    (ok true)
  )
)

(define-public (set-max-coverage-amount (new-max uint))
  (begin
    (asserts! (> new-max u0) (err ERR-INVALID-AMOUNT))
    (asserts! (is-some (var-get authority-contract)) (err ERR-NOT-AUTHORIZED))
    (var-set max-coverage-amount new-max)
    (ok true)
  )
)

(define-public (create-policy (coverage-type (string-ascii 50)) (premium uint) (coverage-amount uint) (duration uint))
  (let
    (
      (policy-id (+ (var-get policy-counter) u1))
      (farmer tx-sender)
      (authority (var-get authority-contract))
    )
    (try! (contract-call? .FarmerRegistry is-registered farmer))
    (try! (validate-coverage-type coverage-type))
    (try! (validate-amount premium))
    (try! (validate-amount coverage-amount))
    (try! (validate-duration duration))
    (asserts! (<= coverage-amount (var-get max-coverage-amount)) (err ERR-INVALID-AMOUNT))
    (asserts! (is-some authority) (err ERR-NOT-AUTHORIZED))
    (try! (stx-transfer? premium tx-sender (unwrap! authority (err ERR-NOT-AUTHORIZED))))
    (map-set policies
      { policy-id: policy-id }
      {
        farmer: farmer,
        coverage-type: coverage-type,
        premium: premium,
        coverage-amount: coverage-amount,
        status: "active",
        created-at: block-height,
        expiry: (+ block-height duration),
        claim-submitted: false
      }
    )
    (map-set policy-funds
      { policy-id: policy-id }
      { balance: premium }
    )
    (var-set policy-counter policy-id)
    (print { event: "policy-created", id: policy-id })
    (ok policy-id)
  )
)

(define-public (cancel-policy (policy-id uint))
  (let
    (
      (policy (unwrap! (map-get? policies { policy-id: policy-id }) (err ERR-INVALID-POLICY)))
      (funds (unwrap! (map-get? policy-funds { policy-id: policy-id }) (err ERR-INVALID-POLICY)))
    )
    (asserts! (is-eq tx-sender (get farmer policy)) (err ERR-NOT-AUTHORIZED))
    (asserts! (is-eq (get status policy) "active") (err ERR-ALREADY-ACTIVE))
    (asserts! (< block-height (get expiry policy)) (err ERR-POLICY-EXPIRED))
    (asserts! (not (get claim-submitted policy)) (err ERR-INVALID-POLICY))
    (map-set policies
      { policy-id: policy-id }
      (merge policy { status: "canceled" })
    )
    (try! (contract-call? .PayoutContract refund-premium policy-id tx-sender (get balance funds)))
    (map-delete policy-funds { policy-id: policy-id })
    (print { event: "policy-canceled", id: policy-id })
    (ok true)
  )
)

(define-public (trigger-claim (policy-id uint))
  (let
    (
      (policy (unwrap! (map-get? policies { policy-id: policy-id }) (err ERR-INVALID-POLICY)))
    )
    (asserts! (is-eq tx-sender (get farmer policy)) (err ERR-NOT-AUTHORIZED))
    (asserts! (is-eq (get status policy) "active") (err ERR-ALREADY-ACTIVE))
    (asserts! (< block-height (get expiry policy)) (err ERR-POLICY-EXPIRED))
    (asserts! (not (get claim-submitted policy)) (err ERR-INVALID-POLICY))
    (map-set policies
      { policy-id: policy-id }
      (merge policy { claim-submitted: true })
    )
    (try! (contract-call? .ClaimsProcessor submit-claim policy-id (get coverage-type policy)))
    (print { event: "claim-triggered", id: policy-id })
    (ok true)
  )
)