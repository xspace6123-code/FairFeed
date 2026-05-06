import { Link } from 'react-router-dom'
import { ArrowRight, BarChart3, TrendingUp, ShieldCheck } from 'lucide-react'

export default function Landing() {
  return (
    <div className="flex flex-col gap-24 py-12">
      {/* Hero Section */}
      <section className="text-center max-w-4xl mx-auto space-y-8">
        <h1 className="text-5xl md:text-7xl font-display font-extrabold tracking-tight">
          The Feed That's <br/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-primary">
            Actually Fair.
          </span>
        </h1>
        <p className="text-xl text-text-muted max-w-2xl mx-auto">
          Stop letting timing decide what goes viral. FairFeed ranks content on merit, not just momentum.
        </p>
        <div className="flex items-center justify-center gap-4 pt-4">
          <Link to="/auth?tab=signup" className="px-8 py-4 rounded-full bg-primary text-white font-medium hover:bg-primary/90 transition flex items-center gap-2">
            Start Posting <ArrowRight className="w-5 h-5" />
          </Link>
          <a href="#how-it-works" className="px-8 py-4 rounded-full bg-surface-2 text-text-main font-medium hover:bg-border transition">
            See How It Works
          </a>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="border-y border-border py-8 bg-surface/50">
        <div className="flex flex-wrap justify-center gap-12 md:gap-24 text-center">
          <div>
            <div className="text-3xl font-mono font-bold text-text-main">12,400</div>
            <div className="text-sm text-text-muted mt-1">Posts Ranked</div>
          </div>
          <div>
            <div className="text-3xl font-mono font-bold text-fair">3,200</div>
            <div className="text-sm text-text-muted mt-1">Fairness Boosts</div>
          </div>
          <div>
            <div className="text-3xl font-mono font-bold text-text-main">89%</div>
            <div className="text-sm text-text-muted mt-1">Creator Satisfaction</div>
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section id="how-it-works" className="space-y-12 max-w-5xl mx-auto">
        <div className="text-center space-y-4">
          <h2 className="text-3xl md:text-4xl font-display font-bold">How It Works</h2>
          <p className="text-text-muted">A transparent algorithm designed to elevate quality.</p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8">
          <div className="bg-surface-2 p-8 rounded-2xl border border-border space-y-4 relative overflow-hidden group hover:border-primary/50 transition">
            <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary mb-6">
              <BarChart3 className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold">1. Quality Driven</h3>
            <p className="text-text-muted leading-relaxed">
              Meaningful engagements like comments and saves weigh more heavily than simple likes.
            </p>
          </div>
          
          <div className="bg-surface-2 p-8 rounded-2xl border border-border space-y-4 relative overflow-hidden group hover:border-trending/50 transition">
            <div className="w-12 h-12 rounded-full bg-trending/20 flex items-center justify-center text-trending mb-6">
              <TrendingUp className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold">2. Anti-Monopoly</h3>
            <p className="text-text-muted leading-relaxed">
              Trending posts get capped bonuses. Already-viral posts leave room for new creators to emerge.
            </p>
          </div>
          
          <div className="bg-surface-2 p-8 rounded-2xl border border-border space-y-4 relative overflow-hidden group hover:border-fair/50 transition">
            <div className="w-12 h-12 rounded-full bg-fair/20 flex items-center justify-center text-fair mb-6">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold">3. Cohort Fairness</h3>
            <p className="text-text-muted leading-relaxed">
              Under-exposed posts are compared against peers published in the same time window and boosted.
            </p>
          </div>
        </div>
      </section>

      {/* The Formula */}
      <section className="max-w-3xl mx-auto text-center space-y-8 bg-surface-2 p-8 md:p-12 rounded-3xl border border-border">
        <h2 className="text-2xl md:text-3xl font-display font-bold">The FairScore Formula</h2>
        <div className="bg-bg p-6 rounded-xl border border-border font-mono text-sm md:text-lg overflow-x-auto text-left md:text-center shadow-[0_0_20px_rgba(0,229,190,0.1)]">
          <span className="text-accent">FairScore</span> = (
            <span className="text-text-main">Quality</span> × <span className="text-primary">α</span>
          ) + (
            <span className="text-text-main">Recency</span> × <span className="text-primary">β</span>
          ) + (
            <span className="text-fair">Fairness</span> × <span className="text-primary">γ</span>
          )
        </div>
      </section>

      {/* Footer */}
      <footer className="text-center text-text-muted text-sm pt-12 border-t border-border">
        © 2026 FairFeed. The feed that ranks on merit.
      </footer>
    </div>
  )
}
