'use client';

import Link from 'next/link';
import Footer from '../components/Footer';

export default function Privacy() {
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
              Privacy Policy
            </h1>

            <div className="prose dark:prose-invert max-w-none">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                Last Updated: January 1, 2026
              </p>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                None of the data you upload is shared with third parties. Your data is processed solely on your device and our secure servers.
                It is automatically cleared when you click back on the browser or exit the website.
              </p>

              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mt-8 mb-4">
                Information We Collect
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                When you use theatrestats, you voluntarily upload a CSV file containing your theatre viewing data. 
                This may include show names, dates, theatres, pricing information, and other details you choose to provide.
              </p>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                You may also optionally provide your name to personalize your statistics dashboard. This name is:
              </p>
              <ul className="list-disc list-inside text-gray-600 dark:text-gray-300 mb-4 ml-4 space-y-1">
                <li>Completely optional - you can skip this field</li>
                <li>Stored only in your browser's session storage</li>
                <li>Never sent to our servers</li>
                <li>Automatically cleared when you close your browser or navigate away from the page</li>
                <li>Used solely to display a personalized greeting on your dashboard</li>
              </ul>

              <p className="text-gray-600 dark:text-gray-300 mb-4">
                Your information is used solely to generate statistics and visualizations for your personal use. 
              </p>

              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mt-8 mb-4">
                Data Storage and Security
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                Your uploaded theatre data is temporarily stored on our secure servers during your session to generate 
                your statistics. We implement appropriate security measures to protect your information.
              </p>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                All data is automatically cleared when you:
              </p>
              <ul className="list-disc list-inside text-gray-600 dark:text-gray-300 mb-4 ml-4 space-y-1">
                <li>Navigate away from the dashboard</li>
                <li>Click "Upload Another File"</li>
                <li>Close your browser</li>
                <li>Use the browser's back button</li>
              </ul>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                Your optional name (if provided) is stored only in your browser's local session storage and is never 
                transmitted to or stored on our servers. It exists only on your device and is automatically deleted when 
                you close your browser or clear your browser data.
              </p>

              {/* <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mt-8 mb-4">
                Data Storage and Security
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
              We implement appropriate security measures to protect your information.
              Your data is temporarily stored on our servers during your session.
              Your data is automatically cleared when you navigate away from the dashboard or upload a new file.
              </p>

              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mt-8 mb-4">
                Data Sharing
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                We do not sell, trade, or share your personal data with third parties. Your theatre statistics are 
                private and remain yours alone.
              </p>

              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mt-8 mb-4">
                Cookies and Tracking
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                We use session storage to maintain your upload ID during your session. We do not use cookies for 
                tracking or advertising purposes.
              </p>

              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mt-8 mb-4">
                Your Rights
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                You have the right to request deletion of your data at any time. Simply navigate away from the 
                dashboard or click "Upload Another File" to clear your data from our servers.
              </p> */}

              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mt-8 mb-4">
                Changes to This Policy
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                We may update this privacy policy from time to time. Any changes will be posted on this page with 
                an updated revision date.
              </p>

              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mt-8 mb-4">
                Contact Us
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                If you have questions about this privacy policy, please visit our <Link href="/contact" className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">contact page</Link>.
              </p>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

