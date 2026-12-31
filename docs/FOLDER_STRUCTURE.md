# Skinora — Folder and File Structure

The complete, up-to-date explanation of every folder and file is in **[MY_PROJECT_GUIDE.md](MY_PROJECT_GUIDE.md)**.

Short version:

```
Skinora/
├── Skinora.code-workspace        Open in VS Code for labelled sections
├── README.md                     Overview, features, installation
├── package.json                  Shortcut commands for the whole project
├── start-skinora.bat             Manual start (double-click)
├── scripts/windows/              Windows automatic start-up scripts
├── docs/                         Documentation (guide, API, images, Windows start-up)
├── client/                       FRONTEND (React + Vite, port 5173)
│   ├── index.html · vite.config.js · package.json
│   ├── public/images/            Built-in images
│   └── src/
│       ├── main.jsx · App.jsx    Start file · site map (page addresses)
│       ├── pages/                HomePage, ShopProductListPage, ProductDetailPage,
│       │                         OrderTrackingPage, ContactPage, AboutPage,
│       │                         CustomerLoginPage, CustomerRegisterPage, CustomerAccountPage,
│       │                         PaymentResultPage (after an online payment)
│       ├── components/           WebsiteHeader, WebsiteFooter, ProductCard, ProductQuickView,
│       │                         ShoppingCartAndCheckout, CustomerAuthParts, HomepageHeroBanner,
│       │                         AiChatBox (AI chat)
│       ├── admin/                AdminDashboard, SalesReport (AI Report), HeroBannerManagement, HomepageBannerManagement,
│       │                         ProductImageManagement, helpers
│       ├── utils/                customerAccountHelpers (email / mobile / password checks),
│       │                         paymentHelpers (payment status labels and badges)
│       ├── context/              ShoppingCartContext (bag memory), CustomerAuthContext (who is logged in)
│       ├── api/                  backendApi (all requests to the server)
│       ├── styles/               website-design.css
│       └── hooks/                useFinishCustomerLogin (merge bag + return to checkout after login)
└── server/                       BACKEND (Node.js + Express, port 5000)
    ├── .env.example · package.json
    ├── scripts/                  reset-admin-password.js, check-sslcommerz.js, payment-simulator.js
    ├── uploads/                  Uploaded images: products/, banners/ (not in Git)
    └── src/
        ├── index.js              Server start file
        ├── database/             databaseConnection.js, sampleData.js, models/
        ├── routes/               productRoutes, orderRoutes, contactRoutes,
        │                         heroBannerRoutes, homepageBannerRoutes,
        │                         aiChatRoutes (AI chat),
        │                         adminLoginRoutes, adminDashboardRoutes, customerAccountRoutes,
        │                         paymentRoutes (online payment return links + admin check),
        │                         paymentSimulatorRoutes (LOCAL demo gateway, not SSLCOMMERZ)
        ├── services/             customerCartService.js (saved bag: prices, stock, duplicates),
        │                         sslcommerzService.js (talks to SSLCOMMERZ),
        │                         aiChatService.js (AI rules, talks to Google Gemini),
        │                         salesReportService.js (AI Report: calculates the sales, the AI writes the text),
        │                         paymentSimulatorPages.js (pages of the local demo gateway),
        │                         orderStockService.js (takes / returns the stock of orders),
        │                         productSaveService.js (checks and saves product prices and stock)
        ├── middleware/           adminAuthentication.js, customerAuthentication.js, imageUpload.js
        └── config/               heroBannerDefaults.js, homepageBannerDefaults.js,
                                  validationRules.js, customerValidation.js
```

How the parts connect: browser → React app (5173) → `/api/...` forwarded to Express (5000) → MongoDB.
