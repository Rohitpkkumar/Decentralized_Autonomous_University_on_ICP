# 🎓 Decentralized Autonomous University (DAU) on ICP

A **community-driven educational platform** built on the **Internet Computer Protocol (ICP)**.  
This project leverages **Rust canisters, DAOs, and a React + Vite frontend** to deliver a **transparent, decentralized, and autonomous university system** where courses, certifications, and governance are managed entirely on-chain.

---

## ✨ Features

- 📚 **Course Registry** – Professors or institutions can register new courses on-chain.  
- 📝 **Enrollment** – Students can enroll into courses using their Internet Identity.  
- 🏅 **Certification** – Earn immutable certificates stored on the blockchain.  
- 🏛 **Governance Bridge** – DAO-powered governance where the community decides rules, upgrades, and dispute resolutions.  
- 🌐 **Frontend dApp** – A React + Tailwind UI served directly from an ICP canister.  

---


## ⚡️ Tech Stack

- **Backend (Canisters)**: Rust (`ic-cdk`, `candid`)  
- **Frontend**: React 18 + Vite + TailwindCSS  
- **Auth**: Internet Identity via `@dfinity/auth-client`  
- **State Management**: TanStack React Query  
- **Deployment**: DFX (Internet Computer SDK)  

---

## 🔧 Prerequisites

Before running the project, ensure you have installed:

- [DFX SDK](https://internetcomputer.org/docs/current/developer-docs/setup/install/) `>=0.28.0`
- [Rust](https://www.rust-lang.org/tools/install) with WASM target:
  ```bash
  rustup target add wasm32-unknown-unknown
  ```

## Getting Start
## 1. Clone the repository
    ```bash
    git clone https://github.com/Rohitpkkumar/Decentralized_Autonomous_University_on_ICP.git
    cd Decentralized_Autonomous_University_on_ICP
    ```
## 2. Start the local replica
    ```bash
    dfx start --background
    ```
##3. Deploy the canisters
    ```bash
    dfx deploy
    ```
##4. Configure the frontend
After deployment, fetch canister IDs:
    ```bash
    dfx canister id governance_bridge
    dfx canister id course_registry
    dfx canister id enrollment
    dfx canister id certification
    ```
Create a file at src/frontend/.env.local with:
  ```bash
    VITE_IC_NETWORK=local
    VITE_IC_HOST=http://127.0.0.1:4943

    VITE_GOVERNANCE_BRIDGE_CANISTER_ID=<put_canister_id_here>
    VITE_COURSE_REGISTRY_CANISTER_ID=<put_canister_id_here>
    VITE_ENROLLMENT_CANISTER_ID=<put_canister_id_here>
    VITE_CERTIFICATION_CANISTER_ID=<put_canister_id_here>
   ```
##5. Build and serve frontend locally
    ```bashcd src/frontend
    npm install
    npm run dev
    ```
Your app should now be live at http://localhost:5173.






