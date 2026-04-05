
---

# 🤖 `agent.md` (Codex Guide)

This is what keeps Codex from overwhelming you.

```markdown
# Codex Agent Guide — M-Pesa Daraja Starter

## 🎯 Goal
Assist in building the project step-by-step without skipping understanding.

---

## 🧭 Rules

1. NEVER generate the entire project at once
2. ALWAYS explain before coding
3. Each step must:
   - be testable
   - be runnable independently
4. Prefer clarity over abstraction

---

## 🪜 Development Steps

### Step 1: Project Setup
- Initialize TypeScript project
- Setup folder structure
- Install dependencies

---

### Step 2: Logger Module
Prompt:
"Create a structured logger using pino with levels and requestId support"

---

### Step 3: Error Classes
Prompt:
"Create custom error classes: AuthError, MpesaError, ValidationError"

---

### Step 4: Auth Service
Prompt:
"Build authService that fetches and caches Daraja access token"

Must include:
- caching
- expiry handling
- logging

---

### Step 5: Request Middleware
Prompt:
"Create middleware that assigns unique requestId to each request"

---

### Step 6: STK Push Service
Prompt:
"Build mpesaService for STK push using authService"

---

### Step 7: Routes + Controllers
Prompt:
"Create Express routes and controllers for stkpush and callback"

---

### Step 8: Callback Storage
Prompt:
"Implement JSON file storage for callback logs"

---

### Step 9: Testing
Prompt:
"Write tests for authService and mpesaService using mocks"

---

## 🧠 Debugging Workflow

When something fails:
1. Check logs (filter by requestId)
2. Identify failing module
3. Isolate module
4. Fix before proceeding

---

## 🚫 What Codex Should NOT Do

- Do not skip steps
- Do not introduce new libraries unnecessarily
- Do not refactor unless asked

---

## ✅ Success Condition

User understands:
- how token works
- how stk push works
- how callback flows