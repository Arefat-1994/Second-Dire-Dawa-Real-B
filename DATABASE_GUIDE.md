# 🗄️ Supabase & PostgreSQL Connection Guide

This guide explains how to connect to your Supabase PostgreSQL database using pgAdmin and troubleshoot common connection issues.

## 🚀 pgAdmin Connection Setup

To view your tables in pgAdmin, follow these steps to add a new server:

1.  **Open pgAdmin** and right-click on **Servers** > **Register** > **Server...**
2.  **General Tab**:
    *   **Name**: `DDREMS-Supabase` (or any name you prefer)
3.  **Connection Tab**:
    *   **Host name/address**: `db.argkbgpchzcrlivzmnpg.supabase.co`
    *   **Port**: `5432` (Direct) or `6543` (Transaction Pooler)
    *   **Maintenance database**: `postgres`
    *   **Username**: `postgres`
    *   **Password**: `arefat`
4.  **Parameters Tab**:
    *   Set **SSL mode** to `require`. This is **MANDATORY** for Supabase.

---

## 🛠️ Troubleshooting Connection Issues

If you cannot connect to the database, check the following:

### 1. SSL Requirement
> [!IMPORTANT]
> Supabase requires SSL for all direct database connections. Ensure "SSL mode" is set to `require` in pgAdmin or your connection string.

### 2. IP Whitelisting / Network Restrictions
If your network or firewall blocks port `5432` or `6543`, you will see a "Connection Timeout" or "ENOTFOUND" error.
*   **Fix**: Ensure your local firewall allows outbound traffic on these ports.
*   **Supabase Dashboard**: Check if you have restricted IPs in the Supabase Dashboard under **Settings** > **Database** > **Network Restrictions**.

### 3. Incorrect Host Name
The database host usually follows the pattern `db.<project-id>.supabase.co`. 
*   **Project ID**: `argkbgpchzcrlivzmnpg`
*   **Host**: `db.argkbgpchzcrlivzmnpg.supabase.co`

### 4. Password Issues
The PostgreSQL password is the one you set when creating the Supabase project. If you've forgotten it, you can reset it in the Supabase Dashboard under **Settings** > **Database**.

---

## 🔑 Admin Credentials
Once connected, you can find the admin users in the `users` table:
*   **Admin**: `admin@ddrems.com` / `admin123`
*   **System Admin**: `systemadmin@ddrems.com` / `admin123`
