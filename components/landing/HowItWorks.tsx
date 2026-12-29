'use client';

import { Upload, FileSearch, Sparkles, FileCheck } from 'lucide-react';
import { motion } from 'framer-motion';

const steps = [
  {
    icon: Upload,
    title: 'Upload PDF Resume',
    description:
      'Upload your text-based PDF. Our stateless parser extracts multi-column layouts in memory without writing to any database.',
  },
  {
    icon: FileSearch,
    title: 'Paste Target JD',
    description:
      'Paste the Responsibilities and Qualifications sections of the role you are targeting.',
  },
  {
    icon: Sparkles,
    title: 'Calibrated ATS Match',
    description:
      'Compare exact hard skills, technical aliases, and domain terms—with optional PII-redacted AI STAR tailoring.',
  },
  {
    icon: FileCheck,
    title: 'Export ATS PDF',
    description:
      'Generate a single-column US Letter or A4 PDF directly in your browser ready for Workday, Greenhouse, and Lever.',
  },
];

export function HowItWorks() {
  return (
    <section className="container py-20 md:py-28 px-4 md:px-6 border-t border-border/40">
      <div className="text-center mb-14">
        <h2 className="text-3xl font-bold tracking-tight md:text-4xl text-white">
          How CareerOps Works
        </h2>
        <p className="mt-4 text-zinc-400 max-w-xl mx-auto text-sm sm:text-base">
          Four transparent steps from raw resume PDF to an ATS-aligned, fact-checked application.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, index) => (
          <motion.div
            key={step.title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, delay: index * 0.06 }}
            className="flex flex-col items-center text-center space-y-4 p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800 hover:border-emerald-500/30 transition-colors relative"
          >
            <span className="absolute -top-3 bg-emerald-500 text-zinc-950 text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center">
              {index + 1}
            </span>
            <div className="p-3.5 rounded-full bg-emerald-500/10 text-emerald-400">
              <step.icon className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold text-white">{step.title}</h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              {step.description}
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
