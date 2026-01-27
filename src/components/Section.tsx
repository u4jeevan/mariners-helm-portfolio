import React from 'react';

interface SectionProps {
  id: string;
  tag: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}

const Section: React.FC<SectionProps> = ({ id, tag, title, description, children }) => {
  return (
    <section id={id} className="py-20 sm:py-24">
      <div className="container mx-auto px-6 text-center">
        <div className="inline-block mx-auto mb-4">
          <span className="bg-sky-500/10 text-sky-400 text-sm font-semibold px-4 py-1.5 rounded-full">
            {tag}
          </span>
        </div>
        <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
          {title}
        </h2>
        {description && (
          <p className="text-lg text-gray-400 max-w-3xl mx-auto mb-12">
            {description}
          </p>
        )}
        <div className="mt-12 text-left">
         {children}
        </div>
      </div>
    </section>
  );
};

export default Section;
