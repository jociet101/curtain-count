'use client';

import Link from 'next/link';
import Footer from '../components/Footer';

export default function About() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 flex flex-col">
      <div className="flex-grow">
        <div className="container mx-auto px-4 py-12 max-w-3xl">
          <Link 
            href="/" 
            className="inline-flex items-center text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 mb-8 transition-colors"
          >
            <svg
              className="w-5 h-5 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            Back to Home
          </Link>

          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-gray-200 dark:border-gray-700">
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-6">
              About theatrestats
            </h1>

            <div className="prose dark:prose-invert max-w-none">
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                theatrestats is a tool designed for theatre enthusiasts by a theatre enthusiast to track and analyze show-going habits. 
                Whether you're a casual theatregoer or a Broadway devotee, theatrestats helps you understand your 
                viewing patterns, spending, and preferences.
              </p>

              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mt-8 mb-4">
                What We Track
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                Our platform analyzes your theatre data to provide insights on:
              </p>
              <ul className="list-disc list-inside text-gray-600 dark:text-gray-300 mb-4 space-y-2">
                <li>Total shows attended and spending habits</li>
                <li>Your most-visited theatres and favorite shows</li>
                <li>Show classifications and types you prefer</li>
                <li>Seating preferences and ticket purchasing methods</li>
                <li>Monthly viewing patterns and trends</li>
                <li>Your theatre crew - people you bring to shows</li>
              </ul>

              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mt-8 mb-4">
                Your Data, Your Privacy
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                We take your privacy seriously. All data processing happens on your device and our secure servers. 
                We don't sell or share your data with third parties. Your theatre statistics are yours alone.
              </p>

              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mt-8 mb-4">
                How It Works
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                Simply upload your show data in CSV format using our template, and we'll instantly generate 
                comprehensive statistics and visualizations. No account needed - your data is processed in real-time 
                and stored only for your current session.
              </p>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

