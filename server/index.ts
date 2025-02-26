import {NextFunction, type Request, Response} from "express";
import {serveStatic, setupVite} from "./vite";
import {inspect} from 'util';
import {expressApp} from "./app";
import {createServer} from "http";

// Configure console logger to fully expand objects.
inspect.defaultOptions.depth = null;

const log = console.log;

async function runServer() {
    const app = expressApp();
    const server = createServer(app);

    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
        const status = err.status || err.statusCode || 500;
        const message = err.message || "Internal Server Error";

        res.status(status).json({message});
        throw err;
    });

    // importantly only setup vite in development and after
    // setting up all the other routes so the catch-all route
    // doesn't interfere with the other routes
    if (app.get("env") === "development") {
        await setupVite(app, server);
    } else {
        serveStatic(app);
    }

    server.listen(5000, '0.0.0.0', () => {
        log(`Application is running at http://0.0.0.0:5000`);
    });
}

runServer();
