# E-learning System Architecture

```mermaid
flowchart LR
    subgraph C[Klientska vrstva]
        T[Teacher Web<br/>Expo Web]
        S[Student Mobile/Web<br/>Expo React Native]
    end

    subgraph A[Backend vrstva]
        B[Node.js + Express API]
        AUTH[Auth modul<br/>JWT Access/Refresh]
        CL[Courses & Lessons modul]
        Q[Quiz modul]
        U[Upload modul]
    end

    subgraph D[Databazova vrstva]
        P[(PostgreSQL)]
    end

    T -->|REST API (JSON)| B
    S -->|REST API (JSON)| B

    B --> AUTH
    B --> CL
    B --> Q
    B --> U

    AUTH --> P
    CL --> P
    Q --> P
    U --> P

    AUTH -. role + ownership check .-> CL
    AUTH -. role + ownership check .-> Q

    classDef client fill:#EEF4FF,stroke:#4A6CF7,stroke-width:1.5px,color:#1D2A57;
    classDef backend fill:#F3FFF6,stroke:#2E9B57,stroke-width:1.5px,color:#174A2B;
    classDef data fill:#FFF8E8,stroke:#C28A00,stroke-width:1.5px,color:#5B4300;

    class T,S client;
    class B,AUTH,CL,Q,U backend;
    class P data;
```
