import express, { type Request, Response, NextFunction } from "express";
import session from 'express-session';
import { registerRoutes } from "./routes";
import { setupVite, serveStatic } from "./vite";
import {inspect} from 'util';

export function expressApp() {
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({extended: false}));
  app.use(session({
    secret: process.env.SESSION_SECRET || 'your-secret-key-123',
    resave: true,
    saveUninitialized: true,
    cookie: {
      secure: false,
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  }));
  app.use((req, res, next) => {
    const origin = req.headers.origin || 'https://localhost';
    res.set('Access-Control-Allow-Origin', origin);
    res.set('Access-Control-Allow-Credentials', 'true');
    res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
    res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    
    // Handle WebSocket upgrade headers
    if (req.headers['upgrade'] === 'websocket') {
      res.set('Connection', 'Upgrade');
      res.set('Upgrade', 'websocket');
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  });
  registerRoutes(app);
  return app;
}

