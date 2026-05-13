import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Home, Leaf } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center cyber-bg">
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="text-center space-y-6">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center mx-auto">
          <Leaf className="w-10 h-10 text-white" />
        </div>
        <div>
          <h1 className="text-8xl font-black gradient-text-green">404</h1>
          <p className="text-xl font-semibold mt-2">Page not found</p>
          <p className="text-muted-foreground text-sm mt-2">This soil sample doesn't exist in our database.</p>
        </div>
        <Link to="/dashboard" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-white font-semibold text-sm hover:opacity-90 transition-all">
          <Home className="w-4 h-4" /> Back to Dashboard
        </Link>
      </motion.div>
    </div>
  );
}
