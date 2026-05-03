// filepath: src/components/PremiumStore.tsx
import React, { useState } from 'react';
import './PremiumStore.css';

interface ProPlan {
  id: string;
  name: string;
  price: number;
  period: 'monthly' | 'yearly';
  description: string;
  features: string[];
  isPopular?: boolean;
  savings?: string;
}

interface PremiumStoreProps {
  isVisible: boolean;
  onClose: () => void;
  onPurchase: (planId: string) => void;
}

const PremiumStore: React.FC<PremiumStoreProps> = ({ isVisible, onClose, onPurchase }) => {
  const [selectedPlan, setSelectedPlan] = useState<string>('pro-lifetime');
  const [isProcessing, setIsProcessing] = useState(false);

  const proPlans: ProPlan[] = [
    {
      id: 'pro-lifetime',
      name: 'Chess Master Pro',
      price: 29.99,
      period: 'yearly',
      description: 'Unlock the full potential of your chess game',
      features: [
        '🧠 AI Coach - Get detailed analysis of your moves',
        '🧠 Personalized improvement recommendations',
        '🧠 Move-by-move feedback and explanations',
        '🧠 Better alternative suggestions',
        '🧠 Performance tracking and accuracy scores',
        '🧠 Pattern recognition and mistake analysis'
      ],
      isPopular: true
    }
  ];

  const handlePurchase = async (planId: string) => {
    setIsProcessing(true);
    
    try {
      // Create Stripe checkout session
      const response = await fetch('http://localhost:8080/api/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          skinId: planId, // backend expects skinId
          userId: localStorage.getItem('chessPlayerId') || 'anonymous'
        })
      });

      const session = await response.json();
      
      // Redirect to Stripe checkout
      window.location.href = session.url;
      
    } catch (error) {
      console.error('Purchase failed:', error);
      setIsProcessing(false);
    }
  };

  const formatPrice = (price: number, period: string) => {
    const formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(price);
    
    if (period === 'monthly') {
      return `${formatted}/month`;
    } else if (period === 'yearly') {
      return `${formatted}/year`;
    }
    return formatted;
  };

  if (!isVisible) return null;

  return (
    <div className="premium-store-overlay">
      <div className="premium-store-modal">
        <div className="store-header">
          <h2>⭐ Go Pro</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div className="store-banner">
          <div className="banner-content">
            <h3>Unlock Your Full Chess Potential</h3>
            <p>Get advanced features, personalized coaching, and exclusive content</p>
            <div className="banner-features">
              <span>🧠 AI-Powered Coaching</span>
              <span>📊 Advanced Analytics</span>
              <span>🏆 Premium Tournaments</span>
            </div>
          </div>
        </div>

        <div className="plans-grid">
          {proPlans.map((plan) => (
            <div 
              key={plan.id} 
              className={`plan-card ${selectedPlan === plan.id ? 'selected' : ''} ${plan.isPopular ? 'popular' : ''}`}
              onClick={() => setSelectedPlan(plan.id)}
            >
              {plan.isPopular && <div className="popular-badge">MOST POPULAR</div>}
              {plan.savings && <div className="savings-badge">{plan.savings}</div>}
              
              <div className="plan-header">
                <h3>{plan.name}</h3>
                <div className="plan-price">
                  <span className="price">{formatPrice(plan.price, plan.period)}</span>
                </div>
                <p className="plan-description">{plan.description}</p>
              </div>
              
              <div className="plan-features">
                {plan.features.map((feature, index) => (
                  <div key={index} className="feature-item">
                    {feature}
                  </div>
                ))}
              </div>
              
              <div className="plan-actions">
                <button 
                  className={`purchase-btn ${selectedPlan === plan.id ? 'selected' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePurchase(plan.id);
                  }}
                  disabled={isProcessing}
                >
                  {isProcessing ? 'Processing...' : 'Get Started'}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="comparison-section">
          <h3>Unlock Your AI Coach</h3>
          <div className="comparison-grid">
            <div className="comparison-item">
              <div className="free-feature">
                <h4>Free Version</h4>
                <p>Play chess against AI</p>
                <ul>
                  <li>❌ No move analysis</li>
                  <li>❌ No improvement suggestions</li>
                  <li>❌ No performance tracking</li>
                  <li>❌ No mistake detection</li>
                </ul>
              </div>
            </div>
            <div className="comparison-item">
              <div className="pro-feature">
                <h4>Pro Version</h4>
                <p>Your personal chess coach</p>
                <ul>
                  <li>✅ AI Coach analyzes every move</li>
                  <li>✅ Better alternative suggestions</li>
                  <li>✅ Performance accuracy scores</li>
                  <li>✅ Personalized training tips</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="store-footer">
          <div className="security-info">
            <span>🔒 Secure payment via Stripe</span>
            <span>💳 30-day money-back guarantee</span>
            <span>🚀 Instant access after purchase</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PremiumStore;
