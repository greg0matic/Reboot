# Overview

This is a comprehensive nutrition and meal tracking mobile application built as a full-stack web app with mobile deployment capabilities. The application serves as an AI-powered food coach that helps users track meals, understand nutritional content, and make better food choices for weight loss, health, and performance goals. The system features conversational meal logging, detailed nutritional analysis, food education through badges and explanations, and comprehensive meal management capabilities.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client-side application is built with React 18 and TypeScript, utilizing a modern component-based architecture with the following key design decisions:

- **React Router**: Hash-based routing for compatibility with mobile app deployment
- **UI Framework**: Radix UI components with shadcn/ui design system for consistent, accessible interface components
- **Styling**: TailwindCSS for utility-first styling with custom theme configuration supporting dark/light modes
- **State Management**: React Query (TanStack Query) for server state management and caching, with React Context for chat functionality
- **Mobile-First Design**: Responsive design optimized for mobile devices with touch interactions

## Backend Architecture
The server follows an Express.js-based RESTful architecture with the following design patterns:

- **Express.js Server**: Custom application factory pattern with modular route registration
- **Session Management**: Express sessions for maintaining user state and chat context
- **Authentication**: JWT-based authentication with Supabase integration
- **File Upload Handling**: Multer middleware for audio file processing (voice recording support)
- **Environment-Based Configuration**: Separate development and production configurations

## Database Layer
The application uses PostgreSQL with Drizzle ORM for type-safe database operations:

- **Schema-First Design**: Drizzle schema definitions with TypeScript types
- **Multi-Environment Support**: Separate database configurations for development (local), staging (Neon), and production (Supabase)
- **Relational Structure**: Normalized schema with proper foreign key relationships between users, chats, messages, and meal data
- **Row Level Security**: Enabled on tables for user data isolation

Key database entities include:
- Chat sessions and message history
- Consumed meals with detailed nutritional tracking
- User memory/preferences storage
- Weight tracking data

## AI Integration Architecture
The application integrates OpenAI's GPT models for conversational meal tracking and food education:

- **Structured Output**: Uses Zod schemas with OpenAI's structured output format for reliable data parsing
- **Prompt Engineering**: Modular prompt system with EJS templating for dynamic content generation
- **Multiple AI Endpoints**: Specialized endpoints for meal logging, food snapshots, badge explanations, and nutritional profiles
- **Conversation Management**: Maintains chat context for natural meal logging conversations

## Mobile Deployment
The application supports mobile deployment through Apache Cordova:

- **Cross-Platform**: Targets both Android and iOS platforms
- **Build Pipeline**: Custom shell scripts for building and deploying mobile applications
- **Asset Management**: Optimized build process for mobile asset delivery

## Development Tools and Build System
- **Vite**: Modern build tool with fast development server and hot module replacement
- **TypeScript**: Full TypeScript implementation across client and server
- **Database Migrations**: Drizzle Kit for schema migrations and database management
- **Environment Management**: Multiple environment configurations for different deployment targets

# External Dependencies

## Core Infrastructure
- **Supabase**: Primary authentication provider and production database hosting
- **Neon Database**: Cloud PostgreSQL for staging environment
- **Google Cloud Functions**: Serverless deployment option for API endpoints

## AI and Machine Learning
- **OpenAI API**: GPT-4 model integration for conversational meal tracking and food education
- **Anthropic Claude**: Alternative AI provider (SDK included for potential future use)

## Development and Deployment
- **Replit**: Development environment with custom Vite plugin for theme management
- **Apache Cordova**: Mobile app packaging and deployment framework
- **FFmpeg**: Audio processing for voice recording features

## Authentication and Security
- **Supabase Auth**: Complete authentication system with social login support
- **JWT**: Token-based authentication for API security

## UI and Design System
- **Radix UI**: Primitive UI components for accessibility and consistency
- **shadcn/ui**: Pre-built component library built on Radix UI
- **Lucide React**: Icon library for consistent iconography

## Data and API Management
- **React Query**: Server state management and caching
- **Zod**: Schema validation for type-safe API communication
- **Drizzle ORM**: Type-safe database queries and migrations

## Media and File Processing
- **RecordRTC**: Browser-based audio recording capabilities
- **Multer**: Server-side file upload handling