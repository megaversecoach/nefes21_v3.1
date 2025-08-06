import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { emailValidator } from "./email-validator";

const app = express();
app.use(express.json({ limit: '5gb' }));
app.use(express.urlencoded({ extended: false, limit: '5gb' }));

// Set longer timeout for large uploads
app.use((req, res, next) => {
  req.setTimeout(30 * 60 * 1000); // 30 minutes
  res.setTimeout(30 * 60 * 1000); // 30 minutes
  next();
});

// Serve static files from public directory
app.use(express.static('public'));

// Serve uploaded files statically
app.use('/uploads', express.static('uploads'));

// Serve attached assets statically
app.use('/attached_assets', express.static('attached_assets'));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const port = parseInt(process.env.PORT || '5000', 10);
  
  const server = await registerRoutes(app);
  
  // Serve test-admin-login.html for debugging
  app.get('/test-admin-login.html', (req, res) => {
    const path = require('path');
    res.sendFile(path.join(__dirname, '../test-admin-login.html'));
  });
  
  // Setup Vite for development or serve static files for production
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  server.listen(port, "0.0.0.0", () => {
    log(`Server listening on port ${port}`);
    
    // Start background email validation
    setTimeout(() => {
      emailValidator.startBackgroundValidation();
    }, 5000); // Start after 5 seconds to let server fully initialize
  });

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });
})();
