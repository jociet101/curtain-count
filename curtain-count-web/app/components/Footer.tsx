import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="mt-8 border-t border-gray-200 dark:border-gray-700 py-4">
      <div className="container mx-auto px-4">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-sm text-gray-600 dark:text-gray-400">
          <Link 
            href="/about" 
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            About
          </Link>
          <span className="hidden sm:inline text-gray-300 dark:text-gray-600">•</span>
          <Link 
            href="/privacy" 
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            Privacy Policy
          </Link>
          <span className="hidden sm:inline text-gray-300 dark:text-gray-600">•</span>
          <Link 
            href="/contact" 
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            Contact
          </Link>
        </div>
        <div className="mt-2 text-center text-xs text-gray-500 dark:text-gray-500">
          © {new Date().getFullYear()} theatrestats. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

