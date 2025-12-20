# API Access Control List (ACL) System

## Overview
The LMS Mobile API implements a robust permission checking system to ensure that authenticated users can only perform actions authorized by their LMS rights. This system mirrors the granular permissions defined in the core LMS application.

## How It Works

### 1. Authentication & Rights Retrieval
When a user authenticates via the API:
1.  A JWT is issued.
2.  On subsequent requests, the `Auth` object is initialized.
3.  The API retrieves the user's `rights` string from the `lms.users` table.
4.  Rights are typically stored as a comma-separated list of keys (e.g., `node_management,customer_view`) or the special key `full_access`.

### 2. Permission Checking Helper
A helper function `api_check_permission($permission)` is defined in `api/index.php`.
- **Function**: `api_has_permission($permission)`
    - Returns `true` if the user has `full_access` OR the specific `$permission`.
    - Returns `false` otherwise.
    - Uses static caching to minimize database queries during a single request.
- **Function**: `api_check_permission($permission)`
    - Calls `api_has_permission`.
    - If it returns `false`, sends a `403 Forbidden` JSON response and terminates the script.

### 3. Usage in Handlers
Permission checks are injected at the beginning of sensitive API handlers.

**Example:**
```php
function handle_delete_node($id) {
    global $DB;
    // Verify user has 'node_management' right before proceeding
    api_check_permission('node_management');
    
    // ... proceed with deletion
}
```

## Permission Mapping

| Endpoint | Action | Required LMS Permission | Description |
| :--- | :--- | :--- | :--- |
| `/clients` | GET | `customer_view` | View customer list |
| `/clients` | POST | `customer_management` | Create new customers |
| `/clients/{id}` | GET | `customer_view` | View customer details |
| `/clients/{id}` | PUT | `customer_management` | Edit customer data |
| `/networks` | GET | `network_management` | View network list |
| `/nodes` | GET | `node_management` | View node list |
| `/nodes` | POST | `node_management` | Create/Add nodes |
| `/nodes/{id}` | DELETE | `node_management` | Delete nodes |
| `/nodes/{id}/access` | POST | `node_connections` | Toggle node access (disconnect/connect) |
| `/nodes/{id}/warning`| POST | `node_management` | Toggle node warning status |
| `/tickets` | GET | `helpdesk_operation` | View tickets |
| `/tickets/{id}` | GET | `helpdesk_operation` | View ticket details |
| `/map` | GET | `network_management` | View network map |
| `/gus` | GET | `customer_management` | Search GUS (add customer flow) |

## Global Search Logic
The global search (`/search`) respects permissions dynamically:
- Searches **Customers** only if user has `customer_view`.
- Searches **Nodes** only if user has `node_management`.
- Searches **Tickets** only if user has `helpdesk_operation`.

## Adding New Endpoints
When adding new API endpoints:
1.  Identify the corresponding permission in `lib/accesstable.php` or existing LMS modules.
2.  Add `api_check_permission('LMS_PERMISSION_KEY')` at the very start of the handler function.
3.  Update this documentation.
