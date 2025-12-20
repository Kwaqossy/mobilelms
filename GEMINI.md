# LMS (LAN Management System) Project Overview

This document provides a summary of the LMS project, its structure, and key information for effective interaction and development.

## 1. Project Purpose and Architecture

LMS (LAN Management System) is a comprehensive application for managing LAN networks, aiming to provide services akin to large ISP companies. It is primarily developed using PHP, Perl, and C, and supports MySQL or PostgreSQL as its database backend. The application features:

*   Customer database management (names, addresses, phones, comments, etc.).
*   Computers inventory (IP, MAC).
*   Financial system (balances, invoices, billing).
*   Configuration file generation.
*   Bandwidth consumption visualization.
*   Request tracker (Helpdesk).
*   Timetable.

The current focus of interaction has been on the LMS Mobile API, designed to allow field workers to manage key data.

## 2. Key Technologies

*   **Backend:** PHP (LMS-UI), Perl (scripts), C (LMS Daemon).
*   **Database:** MariaDB (MySQL compatible) or PostgreSQL.
*   **Web Server:** Apache.
*   **Templating:** Smarty.
*   **Dependencies Management:** Composer.
*   **API:** Uses JWT for authentication.

## 3. Project Structure Highlights

The project is located at `/var/www/html/lms/`.

*   `/var/www/html/lms/lms/`: Main LMS application directory.
    *   `api/index.php`: The primary entry point for the LMS Mobile API.
    *   `lib/`: Contains core LMS libraries, including database abstraction (`LMSDB_common.class.php`, `LMSDB_driver_mysqli.class.php`).
    *   `doc/html/en/devel-db.html`: Detailed documentation on the database structure.
    *   `.htaccess` (in `lms/api/`): Contains rewrite rules for API routing.
*   `/var/www/html/lms/api_documentation.yaml`: OpenAPI specification for the LMS Mobile API.
*   `/var/www/html/lms/configure_apache.sh`: Script used to configure Apache virtual host for LMS.

## 4. Building and Running

### Apache Configuration

The `configure_apache.sh` script (located in the project root) sets up an Apache virtual host, typically at `/etc/apache2/sites-available/new.kobas.pl.conf`, with `DocumentRoot` pointing to `/var/www/html/lms/lms`.

To apply or re-apply the Apache configuration:
```bash
sudo bash /var/www/html/lms/configure_apache.sh
```

### API Access

The LMS Mobile API is accessible via `http://new.kobas.pl/api/`. Endpoints are defined in `api_documentation.yaml`.

### Database Access

*   **Database Type:** MariaDB (MySQL compatible)
*   **Database Name:** `lms`
*   **Credentials (for schema dump/admin tasks):** User `root`, Password `slawek123`

## 5. Development Conventions

*   **PHP Coding Style:** Adheres to typical PHP conventions for older applications.
*   **Database Interaction:** Uses a custom `LMSDB` abstraction layer, requiring specific methods like `Execute()`, `GetAll()`, `GetRow()`, `GetOne()`, and `GetLastInsertID()` for database operations.
*   **Error Handling:** Custom error handling within the `LMSDB` class. Fatal PHP errors can occur if database interactions are not handled precisely, leading to empty HTTP responses. Debugging often requires inspecting Apache error logs (`/var/log/apache2/error.log`).
*   **API Token Management:** JWT tokens are used for authentication. Tokens have a short expiration time, necessitating frequent re-authentication before making API calls.

## 6. Key Learnings from Recent Interaction

*   **API Routing:** Corrected Apache configuration and API internal routing (`$base_path` and `.htaccess` rules) to ensure API endpoints are reachable.
*   **Database Schema Mismatches:** Identified and addressed discrepancies between API code's assumptions and the actual database schema for `customers`, `nodes`, and `macs` tables (e.g., missing `address` column, incorrect `Insert_ID()` method, foreign key constraints for `network_id`).
*   **Debugging Empty Responses:** Empty API responses were typically traced to fatal PHP errors, often due to database interaction issues (e.g., unknown columns, incorrect method calls). Debugging relied on `error_log` messages in the Apache error log.
*   **Implemented Endpoints:**
    *   `/api/login` (POST): Functional.
    *   `/api/clients` (GET): Functional.
    *   `/api/clients/{id}` (GET): Functional, returns client details and associated nodes.
    *   `/api/clients/{id}/nodes` (POST): Implemented and functional for creating new nodes.
    *   `/api/networks` (GET): Implemented and functional for retrieving networks.

## 7. Next Steps in Frontend Application Development (based on `todo.md`)

Based on the `todo.md` project plan, "Etap 1: Budowa API RESTful (Backend)" has been largely completed and verified. The necessary API endpoints for the Minimum Viable Product (MVP) are now functional.

The next logical steps, as outlined in `todo.md`, are:

*   **Etap 2: Projekt Interfejsu i Doświadczenia Użytkownika (UI/UX)**
    1.  Stworzenie prostych makiet (wireframes) dla każdego ekranu aplikacji. (To zadanie musi zostać wykonane przez Ciebie lub projektanta UI/UX. Jako AI nie jestem w stanie tworzyć wizualnych makiet.)
    2.  Zaprojektowanie przepływu nawigacji między ekranami. (To zadanie musi zostać wykonane przez Ciebie lub projektanta UI/UX.)

*   **Etap 3: Implementacja Aplikacji Webowej w React (Frontend)**
    1.  Utworzenie nowego projektu React (np. przy użyciu Vite).
    2.  Zbudowanie interfejsu użytkownika na podstawie makiet z Etapu 2, z wykorzystaniem Bootstrap do stylizacji i responsywności.
    3.  Implementacja logiki do komunikacji z API (logowanie, pobieranie i wysyłanie danych).
    4.  Stworzenie funkcjonalności MVP.
    5.  **Testowanie:** Aplikacja będzie uruchamiana lokalnie w przeglądarce (np. `http://localhost:3000`). Możesz użyć narzędzi deweloperskich przeglądarki (klawisz F12) do symulacji widoku mobilnego.

As an AI agent, I cannot directly perform UI/UX design or create wireframes. However, I can assist in preparing for "Etap 3" by, for example, scaffolding a React project and providing guidance on integrating with the implemented API endpoints.

Please let me know how you would like to proceed with these next steps.

## 8. Security & ACL System

*   **Access Control:** The API implements a granular Access Control List (ACL) system mirroring the core LMS permissions.
*   **Mechanism:** Rights are checked using `api_check_permission($permission)` in `api/index.php`.
*   **Storage:** User rights are stored in `lms.users` table (column `rights`) as comma-separated keys (e.g., `node_management`, `customer_view`) or `full_access`.
*   **Documentation:** Detailed documentation is available in `docs/ACL.md`.
*   **Key Behavior:**
    *   API endpoints automatically return `403 Forbidden` if the authenticated user lacks the specific required right.
    *   `handle_global_search` filters results based on permissions (e.g., users without `customer_view` won't see customer results).