import {NextFunction, type Request, Response} from "express";
import {serveStatic, setupVite} from "./vite";
import {inspect} from 'util';
import {expressApp} from "./app";
import {createServer} from "http";

// Configure console logger to fully expand objects.
inspect.defaultOptions.depth = null;

const log = console.log;

(async () => {
    try {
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

        // Port configuration
        const PORT_RANGE_START = parseInt(process.env.PORT_RANGE_START || '5000', 10);
        const PORT_RANGE_END = parseInt(process.env.PORT_RANGE_END || '5010', 10);
        const PREFERRED_PORT = parseInt(process.env.PORT || '5000', 10);

        // Helper to validate port number
        const isValidPort = (port: number): boolean => {
            return port >= 1024 && port <= 65535;
        };

        // Get the most suitable port
        const getPort = (): number => {
            if (isValidPort(PREFERRED_PORT)) {
                return PREFERRED_PORT;
            }
            return PORT_RANGE_START;
        };

        const initialPort = getPort();
        log(`Starting server with initial port ${initialPort}`);

        const startServer = async (port: number): Promise<void> => {
            try {
                await new Promise<void>((resolve, reject) => {
                    const tryNextPort = (currentPort: number) => {
                        if (currentPort > PORT_RANGE_END) {
                            reject(new Error('No available ports in range'));
                            return;
                        }

                        server.once('error', (err: any) => {
                            if (err.code === 'EADDRINUSE') {
                                log(`Port ${currentPort} is in use, trying next port...`);
                                tryNextPort(currentPort + 1);
                            } else {
                                reject(err);
                            }
                        });

                        server.listen(currentPort, '0.0.0.0', () => {
                            log(`Server successfully started on port ${currentPort}`);
                            log(`Application is running at http://0.0.0.0:${currentPort}`);
                            resolve();
                        });
                    };

                    tryNextPort(port);
                });

                server.keepAliveTimeout = 65000;
            } catch (err: any) {
                log(`Failed to start server: ${err.message}`);
                throw err;
            }
        };

        await startServer(initialPort);

    } catch (error: any) {
        log(`Fatal error: ${error.message}`);
        process.exit(1);
    }
})();