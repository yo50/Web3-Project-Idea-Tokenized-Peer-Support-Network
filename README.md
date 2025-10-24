# 🌍 Tokenized Peer Support Network

Welcome to a decentralized peer support network built on the Stacks blockchain! This platform connects individuals seeking emotional, informational, or practical support with peers who can help, rewarding contributors with tokens. It ensures privacy, trust, and fairness through immutable smart contracts written in Clarity.

## ✨ Features

🔐 **Secure User Registration**: Register with a unique ID and manage privacy settings.  
🤝 **Support Sessions**: Request or provide support sessions with clear agreements.  
💰 **Token Rewards**: Earn tokens for providing support, redeemable for services or benefits.  
🌟 **Reputation System**: Build trust with a transparent reputation score based on contributions.  
⚖️ **Dispute Resolution**: Resolve conflicts fairly with community-driven arbitration.  
🗳️ **Governance**: Vote on platform rules and upgrades using tokens.  
📊 **Session Tracking**: Immutable records of support interactions for transparency.  
🚫 **Anti-Abuse Mechanisms**: Prevent spam or malicious behavior with rate limits and penalties.

## 🛠 How It Works

### For Support Seekers
1. Register on the platform with a unique ID and set privacy preferences.
2. Request a support session, specifying the type (e.g., emotional, informational) and duration.
3. Agree on terms with a supporter and lock tokens as payment.
4. Complete the session and release tokens upon satisfaction, or escalate to dispute resolution.

### For Supporters
1. Register and build a reputation by providing quality support.
2. Accept session requests and provide help based on expertise or availability.
3. Earn tokens and reputation points upon successful session completion.

### For Verifiers/Governance
1. Check session records or user reputation via public contract queries.
2. Participate in governance by staking tokens to vote on platform upgrades.
3. Join dispute resolution as an arbitrator to earn additional rewards.

## 📜 Smart Contracts

The platform is powered by 8 Clarity smart contracts:

1. **UserRegistry.clar**: Manages user registration, profiles, and privacy settings.
2. **SessionManager.clar**: Handles session creation, agreement, and completion tracking.
3. **TokenContract.clar**: Implements the platform's fungible token (SPT) for rewards and payments.
4. **ReputationSystem.clar**: Tracks user reputation based on successful sessions and feedback.
5. **DisputeResolution.clar**: Facilitates community-driven arbitration for conflicts.
6. **GovernanceContract.clar**: Enables token-based voting for platform rules and upgrades.
7. **EscrowContract.clar**: Secures tokens during sessions, releasing them upon completion or dispute resolution.
8. **AntiAbuse.clar**: Enforces rate limits, bans malicious users, and ensures fair participation.

## 🚀 Getting Started

### Prerequisites
- **Stacks Wallet**: To interact with the Stacks blockchain.
- **Clarity Environment**: For deploying and testing contracts (e.g., Clarinet).
- **Node.js**: For running the front-end interface (optional).

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/your-repo/peer-support-network.git
   ```
2. Install dependencies:
   ```bash
   cd peer-support-network
   npm install
   ```
3. Deploy contracts using Clarinet:
   ```bash
   clarinet deploy
   ```

### Usage
- **Register**: Call `register-user` in `UserRegistry.clar` with your ID and preferences.
- **Request Support**: Use `create-session` in `SessionManager.clar` to request help.
- **Provide Support**: Accept sessions via `accept-session` and earn tokens.
- **Verify Records**: Query `get-session-details` or `get-reputation` for transparency.
- **Govern**: Stake tokens in `GovernanceContract.clar` to vote on proposals.

## 🔐 Security and Transparency
- All interactions are recorded immutably on the Stacks blockchain.
- Token transfers are secured via `EscrowContract.clar` to prevent fraud.
- `AntiAbuse.clar` limits spam and penalizes bad actors.
- Reputation scores are transparent and based on verifiable session outcomes.

## 🌟 Why This Matters
This platform addresses the global need for accessible peer support, especially in underserved communities. By incentivizing participation with tokens and ensuring trust through blockchain, it creates a scalable, transparent, and sustainable ecosystem for mutual help.

## 📝 Example Workflow
1. Alice registers and requests emotional support via `SessionManager.clar`.
2. Bob, a registered supporter, accepts and provides a 30-minute session.
3. Tokens are locked in `EscrowContract.clar` during the session.
4. Alice confirms satisfaction, releasing tokens to Bob and boosting his reputation.
5. If a dispute arises, `DisputeResolution.clar` involves community arbitrators.
6. Bob uses tokens to request his own support or vote in governance.

## 🛠 Technical Details
- **Blockchain**: Stacks (Bitcoin Layer-2).
- **Language**: Clarity (secure, predictable smart contract language).
- **Token Standard**: SIP-010 (fungible token standard for Stacks).
- **Deployment**: Contracts are modular and upgradeable via `GovernanceContract.clar`.

## 🤝 Contributing
We welcome contributions! Fork the repo, submit pull requests, or join governance discussions to propose new features.