# Nutrition Tracking Application

## Overview

This is a React-based nutrition tracking application that helps users log and track their meals through an AI-powered chat interface. The application provides comprehensive nutritional analysis, meal suggestions, and coaching insights to support weight loss and healthy eating goals.

## System Architecture

### Full-Stack Architecture
- **Frontend**: React with TypeScript, Vite build system, and Tailwind CSS
- **Backend**: Express.js server with RESTful API endpoints
- **Database**: PostgreSQL with Drizzle ORM for data persistence
- **AI Integration**: OpenAI GPT-4 for conversational meal tracking and coaching
- **Authentication**: Supabase Auth for user management
- **Deployment**: Supports multiple environments (development, staging, production)

### Mobile Support
- Cordova integration for Android app packaging
- Progressive Web App (PWA) capabilities
- Responsive design optimized for mobile devices

### Cloud Functions
- Google Cloud Functions support for serverless deployment
- Configurable for different hosting environments

## Key Components

### Frontend Architecture
- **React Components**: Modular UI components using shadcn/ui design system
- **State Management**: React Context for chat state and user preferences
- **Routing**: React Router for navigation between pages
- **Query Management**: TanStack Query for server state management
- **Styling**: Tailwind CSS with custom theme configuration

### Backend Architecture
- **API Routes**: Express.js routes for chat, meal tracking, and user data
- **Database Layer**: Drizzle ORM with PostgreSQL for data persistence
- **AI Integration**: OpenAI API for meal classification and coaching
- **Session Management**: Express sessions for user state
- **File Upload**: Multer for handling audio recordings and file uploads

### Database Schema
- **Users**: User authentication and profile data
- **Chats**: Conversation sessions for meal tracking
- **Messages**: Individual chat messages with role-based content
- **Consumed Meals**: Tracked meals with nutritional data
- **Weight Tracking**: User weight history and progress

## Data Flow

### Chat-Based Meal Tracking
1. User initiates conversation about a meal
2. AI assistant classifies meal components (generic vs specific)
3. System guides user through detailed meal logging
4. Nutritional metrics are calculated and stored
5. Coaching insights and suggestions are provided

### Meal Classification System
- **Generic Components**: Items requiring further specification (e.g., "burger" needs patty type)
- **Specific Components**: Items with sufficient detail for nutritional analysis
- **Multi-step Conversation**: Iterative refinement of meal details

### Nutritional Analysis
- **Component-based Tracking**: Each meal component tracked separately
- **Nutritional Metrics**: Calories, protein, fat, carbohydrates per component
- **Aggregated Data**: Daily, weekly, and monthly nutritional summaries

## External Dependencies

### Core Technologies
- **React 18**: Frontend framework with modern hooks and concurrent features
- **TypeScript**: Type-safe development across frontend and backend
- **Vite**: Fast build tool and development server
- **Express.js**: Backend web framework
- **PostgreSQL**: Primary database for data persistence

### AI and Machine Learning
- **OpenAI GPT-4**: Conversational AI for meal tracking and coaching
- **Anthropic Claude**: Alternative AI provider for enhanced capabilities
- **Zod**: Schema validation for API requests and responses

### Authentication and Security
- **Supabase**: Authentication, real-time database, and hosting
- **JWT**: Token-based authentication for API security
- **CORS**: Cross-origin resource sharing configuration

### UI and Design
- **shadcn/ui**: Modern React component library
- **Tailwind CSS**: Utility-first CSS framework
- **Radix UI**: Headless UI components for accessibility
- **Lucide React**: Icon library for consistent iconography

### Development Tools
- **Drizzle ORM**: Type-safe database operations
- **Drizzle Kit**: Database migration and introspection tools
- **ESLint**: Code linting and formatting
- **TypeScript Compiler**: Type checking and compilation

## Deployment Strategy

### Development Environment
- **Local Database**: PostgreSQL container using Podman
- **Hot Reload**: Vite development server with HMR
- **Environment Variables**: Separate config for development settings

### Production Environment
- **Database**: Multiple provider support (Supabase, Neon, local PostgreSQL)
- **Build Process**: Optimized production builds with asset bundling
- **Static Assets**: CDN-ready static file serving

### Mobile Deployment
- **Android**: Cordova build process for APK generation
- **Cross-Platform**: PWA capabilities for iOS and Android web apps

### Cloud Deployment
- **Google Cloud Functions**: Serverless deployment option
- **Environment Configuration**: Multiple deployment targets
- **Database Migrations**: Automated schema updates

## Changelog

- July 03, 2025. Initial setup

## User Preferences

Preferred communication style: Simple, everyday language.