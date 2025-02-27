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
    res.set('Access-Control-Allow-Origin', 'https://localhost');
    res.set('Access-Control-Allow-Credentials', 'true');

    if (req.method === 'OPTIONS') {
      // Send response to OPTIONS requests
      res.set('Access-Control-Allow-Methods', 'GET');
      res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.set('Access-Control-Max-Age', '3600');
      res.status(204).send('');
      return;
    }

    next();
  })
  registerRoutes(app);
  return app;
}

