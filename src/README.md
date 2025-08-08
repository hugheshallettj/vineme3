# VineMe App Source Structure

This directory contains the main source code for the VineMe mobile application.

## Folder Structure

- **`components/`** - Reusable UI components
- **`screens/`** - Screen components for navigation
- **`services/`** - API services and external integrations (Supabase)
- **`types/`** - TypeScript type definitions and interfaces
- **`utils/`** - Utility functions and helpers
- **`hooks/`** - Custom React hooks
- **`navigation/`** - Navigation configuration and components

## Path Aliases

The project is configured with TypeScript path aliases for cleaner imports:

- `@components/*` → `src/components/*`
- `@screens/*` → `src/screens/*`
- `@services/*` → `src/services/*`
- `@types/*` → `src/types/*`
- `@utils/*` → `src/utils/*`
- `@hooks/*` → `src/hooks/*`
- `@navigation/*` → `src/navigation/*`

## TypeScript Configuration

The project uses strict TypeScript configuration with:
- Strict mode enabled
- No implicit any
- No unused locals/parameters
- Exact optional property types