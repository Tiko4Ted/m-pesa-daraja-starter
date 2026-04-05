# M-Pesa Daraja Starter — Technical Specification

## 🎯 Objective
Build a modular, debuggable TypeScript backend for Safaricom Daraja API (STK Push).

This project prioritizes:
- Clarity over cleverness
- Debuggability over abstraction
- Step-by-step traceability of failures

---

## 🧱 System Architecture

Client → Route → Controller → Service → External API (Safaricom)
                                      ↓
                                  Callback → Storage

---

## 📦 Modules

### 1. Auth Module (`authService.ts`)
**Responsibility:**
- Generate and cache access token

**Flow:**
1. Encode consumer key + secret
2. Call OAuth endpoint
3. Store token in memory with expiry

**Failure Points:**
- Invalid credentials → AuthError
- Network failure → MpesaError

---

### 2. STK Push Module (`mpesaService.ts`)
**Responsibility:**
- Format request
- Trigger STK Push

**Flow:**
1. Validate input
2. Get token from authService
3. Format payload
4. Send request to Safaricom

**Failure Points:**
- Invalid phone → ValidationError
- Token failure → AuthError
- API rejection → MpesaError

---

### 3. Callback Module (`callbackController.ts`)
**Responsibility:**
- Receive Safaricom response
- Persist to JSON

**Flow:**
1. Receive POST request
2. Log full payload
3. Append to JSON file

**Failure Points:**
- Invalid structure → ValidationError
- File write failure → MpesaError

---

### 4. Logger Module (`logger.ts`)
**Responsibility:**
- Structured logs with levels

**Log Format:**
```json
{
  "level": "info",
  "message": "STK Push initiated",
  "requestId": "abc123",
  "timestamp": "..."
}