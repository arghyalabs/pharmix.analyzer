import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';

interface FloatingGlassPanelProps {
  isOpen: boolean;
  onClose?: () => void;
  children: React.ReactNode;
  title?: string;
  width?: string;
  position?: 'right' | 'center' | 'left';
  showCloseButton?: boolean;
}

export default function FloatingGlassPanel({
  isOpen,
  onClose,
  children,
  title,
  width = 'w-96',
  position = 'right',
  showCloseButton = true,
}: FloatingGlassPanelProps) {
  const isRight = position === 'right';
  const isLeft = position === 'left';
  const isCenter = position === 'center';

  const slideVariants = {
    hidden: {
      opacity: 0,
      x: isRight ? 100 : isLeft ? -100 : 0,
      y: isCenter ? 20 : 0,
      scale: isCenter ? 0.95 : 1,
    },
    visible: {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      transition: { type: 'spring', damping: 25, stiffness: 220 },
    },
    exit: {
      opacity: 0,
      x: isRight ? 120 : isLeft ? -120 : 0,
      y: isCenter ? 25 : 0,
      scale: isCenter ? 0.95 : 1,
      transition: { duration: 0.2 },
    },
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Glass Overlay Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#040608] z-40 backdrop-blur-sm"
          />

          {/* Container Panel Wrapper */}
          <motion.div
            variants={slideVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className={`fixed z-50 flex flex-col bg-[#0b0d10]/85 border border-white/8 shadow-2xl backdrop-blur-lg overflow-hidden ${width} ${
              isRight ? 'top-0 right-0 h-screen rounded-l-2xl' :
              isLeft ? 'top-0 left-0 h-screen rounded-r-2xl' :
              'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-2xl max-h-[85vh]'
            }`}
            style={{
              boxShadow: '-20px 0 50px -10px rgba(0,0,0,0.8), inset 1px 0 0 0 rgba(255,255,255,0.05)',
            }}
          >
            {/* Drawer Header */}
            {(title || showCloseButton) && (
              <div className="flex items-center justify-between border-b border-white/5 px-6 py-4.5">
                {title ? (
                  <h3 className="text-xs font-bold text-white tracking-tight uppercase">
                    {title}
                  </h3>
                ) : (
                  <div />
                )}
                {showCloseButton && onClose && (
                  <button
                    onClick={onClose}
                    className="p-1.5 rounded-lg bg-white/5 border border-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            )}

            {/* Scrollable Body Content */}
            <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
