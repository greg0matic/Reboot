import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Simple logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} ${res.statusCode} in ${duration}ms`);
  });
  next();
});

(async () => {
  try {
    log('Starting server initialization...');

    // Create server instance with routes
    const server = registerRoutes(app);

    // Basic error handling
    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      console.error('Error:', err.message);
      res.status(500).json({ message: err.message || 'Internal Server Error' });
    });

    // Setup Vite or static files based on environment
    if (process.env.NODE_ENV === "development") {
      await setupVite(app, server);
      log('Vite setup completed in development mode');
    } else {
      // Serve static files from the dist/public directory
      const staticPath = path.resolve(__dirname, "..", "dist", "public");
      app.use(express.static(staticPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.resolve(staticPath, "index.html"));
      });
      log('Static files setup completed in production mode');
    }

    // Start server
    const PORT = 5000;
    server.listen(PORT, "0.0.0.0", () => {
      log(`Server started successfully on port ${PORT}`);
    });

    // Basic cleanup
    process.on('SIGTERM', () => {
      log('Received SIGTERM, shutting down gracefully');
      server.close(() => {
        log('Server closed successfully');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      log('Received SIGINT, shutting down gracefully');
      server.close(() => {
        log('Server closed successfully');
        process.exit(0);
      });
    });

  } catch (error: any) {
    log(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
})();