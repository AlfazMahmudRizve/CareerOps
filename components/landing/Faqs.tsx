'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const faqs = [
  {
    question: 'Is CareerOps free to use?',
    answer:
      'Yes. Our calibrated ATS keyword scanner and single-column ATS resume PDF builder are free with no credit card required. Optional AI STAR tailoring includes daily free usage and supports bringing your own free Groq API key for unlimited tailoring.',
  },
  {
    question: 'How does CareerOps protect my resume privacy?',
    answer:
      'CareerOps uses a stateless zero-database architecture. Uploaded PDFs and job descriptions are processed ephemerally in server memory during your active request and discarded—never saved to a database. When you run AI tailoring, direct contact details (email, phone, LinkedIn, portfolio URLs) are redacted into placeholders before inference and restored in your browser.',
  },
  {
    question: 'Does CareerOps use AI to rewrite my resume?',
    answer:
      'Core ATS keyword scanning is 100% deterministic so scores are repeatable and transparent. When you choose to open the AI STAR Tailor workspace, our LLM rewrites your existing bullets using the STAR framework and runs an automated post-generation fact verifier to flag any unverified metrics or employer names.',
  },
  {
    question: 'What is an ATS score and how does Workday rank resumes?',
    answer:
      'Applicant Tracking Systems like Workday, Greenhouse, and Lever parse resumes into structured fields and rank or filter candidates by required skills and experience relevance. A match score above 75–80% with authentic evidence of required hard skills gives recruiters an immediate signal to advance your application.',
  },
  {
    question: 'Why does CareerOps export a single-column PDF without photos?',
    answer:
      'Multi-column layouts, tables, graphics, and headshots often scramble reading order in legacy enterprise ATS parsers and violate US/UK/EU EEOC hiring best practices. CareerOps exports clean, linear single-column PDFs in both US Letter and A4 formats.',
  },
  {
    question: 'Can CareerOps read multi-column or scanned PDF resumes?',
    answer:
      'Yes—our layout-aware PDF parser handles multi-column resumes cleanly. If you upload an image-only scan with no selectable text layer, CareerOps warns you immediately so you can re-export a text-based PDF before applying to an ATS.',
  },
];

export function Faqs() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="py-20 sm:py-28 bg-muted/20 border-t border-border/40">
      <div className="mx-auto max-w-4xl px-6 lg:px-8">
        <h2 className="text-2xl font-bold leading-10 tracking-tight text-white sm:text-4xl mb-8">
          Frequently Asked Questions
        </h2>
        <dl className="divide-y divide-zinc-800 border-t border-zinc-800">
          {faqs.map((faq, index) => {
            const isOpen = index === openIndex;
            const panelId = `faq-panel-${index}`;
            return (
              <div key={faq.question} className="py-5">
                <dt>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className="flex w-full items-start justify-between text-left text-zinc-100 hover:text-emerald-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-md py-1"
                  >
                    <span className="text-base font-semibold leading-7 pr-4">{faq.question}</span>
                    <span className="ml-4 flex h-7 items-center shrink-0">
                      <ChevronDown
                        className={`h-5 w-5 text-zinc-400 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-emerald-400' : ''
                        }`}
                      />
                    </span>
                  </button>
                </dt>
                {isOpen && (
                  <dd id={panelId} className="mt-2 pr-8">
                    <p className="text-sm sm:text-base leading-7 text-zinc-300">{faq.answer}</p>
                  </dd>
                )}
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}
