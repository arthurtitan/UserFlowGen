# CRM Pipeline Kanban Application

## Overview

This is a lead management CRM application built with a React frontend and Express backend. The system allows users to register, login, and manage leads through a Kanban-style pipeline interface. Users can create leads, track interactions, import data from CSV files, and organize leads across different sales stages (Novo, Em Contato, Negociação, Fechado, Perdido).

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Components**: Shadcn/ui component library with Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens and CSS variables
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for client-side routing
- **Forms**: React Hook Form with Zod validation
- **Drag & Drop**: DND Kit for Kanban board functionality

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Session Management**: Express sessions for authentication (cookie-based)
- **API Design**: RESTful endpoints with proper error handling
- **Development Server**: Custom Vite integration for development mode
- **Password Security**: Bcrypt for password hashing

### Database Layer
- **ORM**: Drizzle ORM for type-safe database operations
- **Database**: PostgreSQL (configured for Neon serverless)
- **Schema**: Structured with users, profiles, leads, interactions, and imports tables
- **Migrations**: Drizzle Kit for database schema management

### Authentication System
- **Strategy**: Session-based authentication with secure cookies
- **User Management**: Registration and login with email/password
- **Security**: Password hashing, session management, and authentication middleware
- **Profile System**: Separate user profiles linked to authentication

### File Upload Integration
- **Provider**: Google Cloud Storage integration
- **Upload Library**: Uppy for file handling and upload UI
- **File Processing**: CSV import functionality for bulk lead creation

## External Dependencies

- **Database**: Neon serverless PostgreSQL for data persistence
- **File Storage**: Google Cloud Storage for file uploads and CSV imports
- **UI Components**: Radix UI primitives for accessible component foundation
- **Date Handling**: date-fns for date formatting and manipulation (Portuguese locale)
- **Validation**: Zod for runtime type checking and form validation
- **Development Tools**: Replit-specific plugins for development environment integration