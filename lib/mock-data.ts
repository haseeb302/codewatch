export type NodeType = "entry" | "service" | "middleware" | "util" | "model" | "component"

export interface GraphNode {
  id: string
  label: string
  type: NodeType
  x: number
  y: number
  highlighted: boolean
  description: string
  role: string
  snippet: string
}

export interface GraphEdge {
  from: string
  to: string
  highlighted: boolean
  label?: string
}

export interface QueryResult {
  query: string
  nodes: GraphNode[]
  edges: GraphEdge[]
  explanation: ExplanationStep[]
}

export interface ExplanationStep {
  step: number
  title: string
  file: string
  description: string
}

export const MOCK_RESULTS: Record<string, QueryResult> = {
  "How does authentication work?": {
    query: "How does authentication work?",
    nodes: [
      {
        id: "login",
        label: "LoginPage.tsx",
        type: "component",
        x: 160,
        y: 80,
        highlighted: true,
        description: "The main login UI component that renders the login form and handles user input.",
        role: "Entry point for authentication — collects email/password and dispatches login action.",
        snippet: `export function LoginPage() {\n  const { mutate: login } = useLogin()\n  return (\n    <form onSubmit={(e) => {\n      e.preventDefault()\n      login({ email, password })\n    }}>\n      <Input type="email" />\n      <Input type="password" />\n      <Button type="submit">Login</Button>\n    </form>\n  )\n}`,
      },
      {
        id: "useLogin",
        label: "useLogin.ts",
        type: "util",
        x: 380,
        y: 80,
        highlighted: true,
        description: "A React Query mutation hook that wraps the login API call.",
        role: "Bridges UI to authService — handles loading and error state.",
        snippet: `export function useLogin() {\n  return useMutation({\n    mutationFn: (creds) => authService.login(creds),\n    onSuccess: (data) => {\n      setToken(data.token)\n      router.push('/dashboard')\n    }\n  })\n}`,
      },
      {
        id: "authService",
        label: "authService.ts",
        type: "service",
        x: 600,
        y: 80,
        highlighted: true,
        description: "Core authentication service that communicates with the backend API.",
        role: "Makes the POST /auth/login request and returns a JWT on success.",
        snippet: `export const authService = {\n  async login(credentials: LoginDTO) {\n    const res = await api.post('/auth/login', credentials)\n    return res.data\n  }\n}`,
      },
      {
        id: "authMiddleware",
        label: "authMiddleware.ts",
        type: "middleware",
        x: 600,
        y: 260,
        highlighted: true,
        description: "Express middleware that validates JWT tokens on protected routes.",
        role: "Intercepts requests, verifies JWT, and attaches user context.",
        snippet: `export function authMiddleware(req, res, next) {\n  const token = req.headers.authorization?.split(' ')[1]\n  if (!token) return res.status(401).json({ error: 'Unauthorized' })\n  const payload = jwt.verify(token, process.env.JWT_SECRET)\n  req.user = payload\n  next()\n}`,
      },
      {
        id: "userModel",
        label: "User.model.ts",
        type: "model",
        x: 380,
        y: 260,
        highlighted: false,
        description: "Mongoose/Prisma model defining the User schema.",
        role: "Data layer — accessed by auth routes to validate credentials.",
        snippet: `export const UserSchema = new Schema({\n  email: { type: String, unique: true },\n  passwordHash: String,\n  createdAt: { type: Date, default: Date.now }\n})`,
      },
      {
        id: "authRoute",
        label: "auth.route.ts",
        type: "service",
        x: 160,
        y: 260,
        highlighted: false,
        description: "Express router defining authentication endpoints.",
        role: "Exposes /login, /logout, and /refresh-token endpoints.",
        snippet: `router.post('/login', async (req, res) => {\n  const user = await User.findOne({ email: req.body.email })\n  const valid = await bcrypt.compare(req.body.password, user.passwordHash)\n  if (!valid) return res.status(401).json({ error: 'Invalid credentials' })\n  res.json({ token: signJWT(user) })\n})`,
      },
    ],
    edges: [
      { from: "login", to: "useLogin", highlighted: true, label: "calls" },
      { from: "useLogin", to: "authService", highlighted: true, label: "mutationFn" },
      { from: "authService", to: "authRoute", highlighted: true, label: "POST /auth/login" },
      { from: "authRoute", to: "userModel", highlighted: false, label: "queries" },
      { from: "authMiddleware", to: "authService", highlighted: false, label: "validates" },
    ],
    explanation: [
      {
        step: 1,
        title: "User submits credentials",
        file: "LoginPage.tsx",
        description: "The login form collects email and password. On submit it calls the useLogin mutation hook.",
      },
      {
        step: 2,
        title: "Mutation hook dispatched",
        file: "useLogin.ts",
        description: "React Query's useMutation wraps the call to authService.login, managing loading and error state automatically.",
      },
      {
        step: 3,
        title: "API request sent",
        file: "authService.ts",
        description: "authService makes a POST request to /auth/login with the credentials. On success, the returned JWT is stored.",
      },
      {
        step: 4,
        title: "Server validates & responds",
        file: "auth.route.ts",
        description: "The Express route looks up the user, verifies the password with bcrypt, then signs and returns a JWT.",
      },
      {
        step: 5,
        title: "Middleware protects routes",
        file: "authMiddleware.ts",
        description: "Subsequent requests to protected routes pass through authMiddleware, which verifies the JWT and attaches req.user.",
      },
    ],
  },

  "How is payment processed?": {
    query: "How is payment processed?",
    nodes: [
      {
        id: "checkout",
        label: "CheckoutPage.tsx",
        type: "component",
        x: 160,
        y: 80,
        highlighted: true,
        description: "The checkout page where users review their cart and initiate payment.",
        role: "Entry point for payment flow — renders cart summary and payment form.",
        snippet: `export function CheckoutPage() {\n  const { mutate: checkout } = useCheckout()\n  return (\n    <div>\n      <CartSummary />\n      <PaymentForm onSubmit={checkout} />\n    </div>\n  )\n}`,
      },
      {
        id: "paymentForm",
        label: "PaymentForm.tsx",
        type: "component",
        x: 380,
        y: 80,
        highlighted: true,
        description: "Stripe Elements-powered payment form component.",
        role: "Collects card info securely via Stripe Elements and tokenizes it.",
        snippet: `export function PaymentForm({ onSubmit }) {\n  const stripe = useStripe()\n  const elements = useElements()\n  const handlePay = async () => {\n    const { paymentMethod } = await stripe.createPaymentMethod({ elements })\n    onSubmit({ paymentMethodId: paymentMethod.id })\n  }\n  return <PaymentElement />\n}`,
      },
      {
        id: "useCheckout",
        label: "useCheckout.ts",
        type: "util",
        x: 600,
        y: 80,
        highlighted: true,
        description: "React Query mutation hook for the checkout API call.",
        role: "Sends the payment method ID to the backend and handles response.",
        snippet: `export function useCheckout() {\n  return useMutation({\n    mutationFn: (data) => paymentService.charge(data),\n    onSuccess: () => router.push('/order-confirmed')\n  })\n}`,
      },
      {
        id: "paymentService",
        label: "paymentService.ts",
        type: "service",
        x: 600,
        y: 260,
        highlighted: true,
        description: "Service layer that wraps the Stripe Node SDK for server-side operations.",
        role: "Creates payment intents and confirms charges on the Stripe API.",
        snippet: `export const paymentService = {\n  async charge({ paymentMethodId, amount }) {\n    const intent = await stripe.paymentIntents.create({\n      amount, currency: 'usd',\n      payment_method: paymentMethodId,\n      confirm: true\n    })\n    return intent\n  }\n}`,
      },
      {
        id: "orderModel",
        label: "Order.model.ts",
        type: "model",
        x: 380,
        y: 260,
        highlighted: false,
        description: "Database model for persisting order records.",
        role: "Stores order details including Stripe payment intent ID.",
        snippet: `export const OrderSchema = new Schema({\n  userId: ObjectId,\n  items: [{ productId: ObjectId, qty: Number }],\n  total: Number,\n  stripeIntentId: String,\n  status: { type: String, enum: ['pending','paid','failed'] }\n})`,
      },
      {
        id: "webhookHandler",
        label: "stripe.webhook.ts",
        type: "service",
        x: 160,
        y: 260,
        highlighted: false,
        description: "Stripe webhook handler for async payment confirmation.",
        role: "Listens for payment_intent.succeeded events to finalize orders.",
        snippet: `router.post('/webhook', express.raw({ type: 'application/json' }), (req, res) => {\n  const event = stripe.webhooks.constructEvent(req.body, sig, secret)\n  if (event.type === 'payment_intent.succeeded') {\n    fulfillOrder(event.data.object.id)\n  }\n  res.json({ received: true })\n})`,
      },
    ],
    edges: [
      { from: "checkout", to: "paymentForm", highlighted: true, label: "renders" },
      { from: "paymentForm", to: "useCheckout", highlighted: true, label: "onSubmit" },
      { from: "useCheckout", to: "paymentService", highlighted: true, label: "mutationFn" },
      { from: "paymentService", to: "orderModel", highlighted: false, label: "creates" },
      { from: "webhookHandler", to: "orderModel", highlighted: false, label: "updates" },
    ],
    explanation: [
      {
        step: 1,
        title: "User reviews cart and pays",
        file: "CheckoutPage.tsx",
        description: "The checkout page renders CartSummary and PaymentForm. On submit, the useCheckout mutation is triggered.",
      },
      {
        step: 2,
        title: "Card tokenized by Stripe",
        file: "PaymentForm.tsx",
        description: "Stripe Elements captures card details client-side and converts them to a secure paymentMethodId.",
      },
      {
        step: 3,
        title: "Payment request sent",
        file: "useCheckout.ts",
        description: "The mutation hook sends the paymentMethodId to the backend via paymentService.charge.",
      },
      {
        step: 4,
        title: "Stripe charge created",
        file: "paymentService.ts",
        description: "The server creates a Stripe PaymentIntent and confirms it. On success, the order is created in the database.",
      },
      {
        step: 5,
        title: "Webhook confirms fulfillment",
        file: "stripe.webhook.ts",
        description: "Stripe sends a webhook event on payment success, allowing async order fulfillment and status updates.",
      },
    ],
  },
}

export const DEFAULT_RESULT = MOCK_RESULTS["How does authentication work?"]

export function getResultForQuery(query: string): QueryResult {
  const lower = query.toLowerCase()
  for (const key of Object.keys(MOCK_RESULTS)) {
    if (lower.includes("auth") || lower.includes("login") || lower.includes("sign")) {
      return MOCK_RESULTS["How does authentication work?"]
    }
    if (lower.includes("pay") || lower.includes("checkout") || lower.includes("stripe") || lower.includes("order")) {
      return MOCK_RESULTS["How is payment processed?"]
    }
  }
  // Generic fallback — return auth flow
  return {
    ...MOCK_RESULTS["How does authentication work?"],
    query,
  }
}
