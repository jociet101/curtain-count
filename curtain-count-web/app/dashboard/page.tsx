'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Footer from '../components/Footer';
import { toPng } from 'html-to-image';
import { saveAs } from 'file-saver';

interface Stats {
  total_shows: number;
  total_spent: number;
  avg_price: number;
  unique_shows: number;
  unique_theatres: number;
  total_minutes: number;
  unique_people: number;
  most_visited_theatres: Array<{name: string; count: number; shows: Array<string>}>;
  most_seen_shows: Array<{name: string; count: number}>;
  most_unique_shows_theatres: Array<{name: string; count: number; shows: Array<string>}>;
}

export default function Dashboard() {
  const router = useRouter();
  const [uploadId, setUploadId] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const dashboardRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);

  // // ALL THE STATS
  // const [totalShows, setTotalShows] = useState<number | null>(null);
  // const [totalSpent, setTotalSpent] = useState<number | null>(null);
  // const [avgPrice, setAvgPrice] = useState<number | null>(null);

  ///////////////////////

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [peopleStats, setPeopleStats] = useState<Array<{name: string; count: number}>>([]);
  const [rowStats, setRowStats] = useState<Array<{row: string; count: number}>>([]);
  const [classificationStats, setClassificationStats] = useState<Array<{classification: string; count: number}>>([]);
  const [classificationUniqueMode, setClassificationUniqueMode] = useState(false);
  const [classificationShowTypeFilter, setClassificationShowTypeFilter] = useState<string>('All');
  const [showTypeStats, setShowTypeStats] = useState<Array<{show_type: string; count: number}>>([]);
  const [showTypeUniqueMode, setShowTypeUniqueMode] = useState(false);
  const [revivalShowTypeFilter, setRevivalShowTypeFilter] = useState<string>('All');
  const [timeDetailedMode, setTimeDetailedMode] = useState(true);
  const [dayOfWeekStats, setDayOfWeekStats] = useState<Array<{day: string; count: number}>>([]);
  const [seatSectionStats, setSeatSectionStats] = useState<Array<{seat_section: string; count: number}>>([]);
  const [revivalStats, setRevivalStats] = useState<Array<{revival: string; count: number}>>([]);
  const [cityStats, setCityStats] = useState<Array<{city: string; count: number}>>([]);
  // const [rankedTicketPairs, setRankedTicketPairs] = useState<Array<{ticket_type: string; purchase_method: string; count: number}>>([]);
  const [monthlyStats, setMonthlyStats] = useState<Array<{year_month: string; year: number; month: number; count: number}>>([]);
  const [monthlyYearFilter, setMonthlyYearFilter] = useState<string>('All');
  // const [availableYears, setAvailableYears] = useState<number[]>([]);
  // const [selectedYear, setSelectedYear] = useState<number | null>(null);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

  const formatMinutes = (minutes: number, detailed: boolean = true): string => {
    if (!detailed) {
      return `${minutes.toLocaleString()} minutes`;
    }
    
    const days = Math.floor(minutes / (60 * 24));
    const hours = Math.floor((minutes % (60 * 24)) / 60);
    const mins = minutes % 60;
    
    const parts: string[] = [];
    if (days > 0) parts.push(`${days} ${days === 1 ? 'day' : 'days'}`);
    if (hours > 0) parts.push(`${hours} ${hours === 1 ? 'hr' : 'hrs'}`);
    if (mins > 0 || parts.length === 0) parts.push(`${mins} ${mins === 1 ? 'min' : 'mins'}`);
    
    return parts.join(' ');
  };

  // Word Cloud component
  const WordCloud = ({ data }: { data: Array<{name: string; count: number}> }) => {
    if (data.length === 0) return null;

    const maxCount = Math.max(...data.map(d => d.count), 1);
    const minCount = Math.min(...data.map(d => d.count), 1);
    
    // Color palette for word cloud
    const colors = [
      '#3B82F6', // blue
      '#10B981', // green
      '#F59E0B', // amber
      '#EF4444', // red
      '#8B5CF6', // purple
      '#EC4899', // pink
      '#06B6D4', // cyan
      '#84CC16', // lime
      '#F97316', // orange
      '#6366F1', // indigo
    ];

    // Calculate font size: min 12px, max 48px, scaled by count
    const getFontSize = (count: number): number => {
      if (maxCount === minCount) return 24; // All same count, use medium size
      const ratio = (count - minCount) / (maxCount - minCount);
      return Math.round(12 + (ratio * 36)); // 12px to 48px range
    };

    // Shuffle array for random color distribution
    const shuffledData = [...data].sort(() => Math.random() - 0.5);

    // Balance items across rows by character length
    const balanceRows = (items: typeof shuffledData) => {
      if (items.length === 0) return [];
      
      // Calculate total character count
      const totalChars = items.reduce((sum, item) => sum + item.name.length, 0);
      const numRows = Math.ceil(Math.sqrt(items.length)); // Roughly square layout
      const targetCharsPerRow = totalChars / numRows;
      
      const rows: typeof items[] = [];
      let currentRow: typeof items = [];
      let currentRowChars = 0;
      
      for (const item of items) {
        const itemLength = item.name.length;
        
        // If adding this item would exceed target and we have items in current row, start new row
        if (currentRowChars > 0 && currentRowChars + itemLength > targetCharsPerRow * 1.3) {
          rows.push([...currentRow]);
          currentRow = [item];
          currentRowChars = itemLength;
        } else {
          currentRow.push(item);
          currentRowChars += itemLength;
        }
      }
      
      // Add remaining items
      if (currentRow.length > 0) {
        rows.push(currentRow);
      }
      
      return rows;
    };

    const rows = balanceRows(shuffledData);

    return (
      <div className="p-4 min-h-[300px]">
        {rows.map((row, rowIndex) => (
          <div key={rowIndex} className="flex flex-wrap items-center justify-center gap-3 mb-2">
            {row.map((person, index) => {
              const fontSize = getFontSize(person.count);
              const globalIndex = rows.slice(0, rowIndex).reduce((sum, r) => sum + r.length, 0) + index;
              const color = colors[globalIndex % colors.length];
              
              return (
                <span
                  key={person.name}
                  className="group relative inline-block font-semibold hover:scale-110 transition-transform cursor-default"
                  style={{
                    fontSize: `${fontSize}px`,
                    color: color,
                  }}
                >
                  {person.name}
                  {/* Tooltip on hover */}
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 whitespace-nowrap">
                    <div className="bg-gray-900 dark:bg-gray-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-lg">
                      {person.count} {person.count === 1 ? 'show' : 'shows'}
                      {/* Tooltip arrow */}
                      <div className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-px">
                        <div className="border-4 border-transparent border-t-gray-900 dark:border-t-gray-700"></div>
                      </div>
                    </div>
                  </div>
                </span>
              );
            })}
          </div>
        ))}
      </div>
    );
  };

  // Pie chart helper function
  const PieChart = ({ data, colors, size = 200 }: { data: Array<{label: string; count: number}>, colors: string[], size?: number }) => {
    const total = data.reduce((sum, item) => sum + item.count, 0);
    if (total === 0) return null;

    let currentAngle = -90; // Start from top
    const radius = size / 2;
    const center = size / 2;

    const slices = data.map((item, index) => {
      const percentage = item.count / total;
      const angle = percentage * 360;
      const startAngle = currentAngle;
      const endAngle = currentAngle + angle;
      currentAngle = endAngle;

      const x1 = center + radius * Math.cos((startAngle * Math.PI) / 180);
      const y1 = center + radius * Math.sin((startAngle * Math.PI) / 180);
      const x2 = center + radius * Math.cos((endAngle * Math.PI) / 180);
      const y2 = center + radius * Math.sin((endAngle * Math.PI) / 180);
      const largeArcFlag = angle > 180 ? 1 : 0;

      return {
        path: `M ${center} ${center} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`,
        color: colors[index % colors.length],
        label: item.label,
        count: item.count,
        percentage: (percentage * 100).toFixed(1),
      };
    });

    return (
      <div className="flex items-center justify-center">
        <svg width={size} height={size} className="transform -rotate-90">
          {slices.map((slice, index) => (
            <path
              key={index}
              d={slice.path}
              fill={slice.color}
              stroke="white"
              strokeWidth="2"
              className="transition-opacity hover:opacity-80"
            />
          ))}
        </svg>
      </div>
    );
  };

  useEffect(() => {
    // Get upload_id and user name from sessionStorage
    const storedUploadId = sessionStorage.getItem('upload_id');
    const storedUserName = sessionStorage.getItem('user_name');
    
    if (!storedUploadId) {
      setError('No upload ID found. Please upload a file first.');
      setLoading(false);
      return;
    }

    setUploadId(storedUploadId);
    setUserName(storedUserName);
  }, []);

  // Fetch revival stats when filter changes
  useEffect(() => {
    if (!uploadId) return;
    
    const fetchRevivalStats = async (showTypeFilter: string = 'All') => {
      try {
        const filterParam = showTypeFilter !== 'All' ? `?show_type_filter=${showTypeFilter}` : '';
        console.log(`${API_URL}/revival_stats/${uploadId}${filterParam}`);
        const response = await fetch(`${API_URL}/revival_stats/${uploadId}${filterParam}`);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch revival stats: ${response.status}`);
        }

        const data = await response.json();
        setRevivalStats(data || []);
      } catch (err) {
        console.error('Error fetching revival stats:', err);
      }
    };

    fetchRevivalStats(revivalShowTypeFilter);
  }, [uploadId, revivalShowTypeFilter, API_URL]);

  // Fetch classification stats when filter or mode changes
  useEffect(() => {
    if (!uploadId) return;
    
    const fetchClassificationStats = async (unique: boolean = false, showTypeFilter: string = 'All') => {
      try {
        const filterParam = showTypeFilter !== 'All' ? `&show_type_filter=${showTypeFilter}` : '';
        const response = await fetch(`${API_URL}/classification_stats/${uploadId}?unique=${unique}${filterParam}`);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch classification stats: ${response.status}`);
        }

        const data = await response.json();
        setClassificationStats(data || []);
      } catch (err) {
        console.error('Error fetching classification stats:', err);
      }
    };

    fetchClassificationStats(classificationUniqueMode, classificationShowTypeFilter);
  }, [uploadId, classificationUniqueMode, classificationShowTypeFilter, API_URL]);

  useEffect(() => {
    if (!uploadId) return;

    // Fetch row stats
    const fetchRowStats = async () => {
      try {
        const response = await fetch(`${API_URL}/row_stats/${uploadId}`);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch row stats: ${response.status}`);
        }

        const data = await response.json();
        setRowStats(data || []);
      } catch (err) {
        console.error('Error fetching row stats:', err);
      } finally {
        // next fetch method will go above this one and be called here.
      }
    };

    // Fetch seat section stats
    const fetchSeatSectionStats = async () => {
      try {
        const response = await fetch(`${API_URL}/seat_section_stats/${uploadId}`);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch seat section stats: ${response.status}`);
        }

        const data = await response.json();
        setSeatSectionStats(data || []);
      } catch (err) {
        console.error('Error fetching seat section stats:', err);
      } finally {
        fetchRowStats();
      }
    };

    // Fetch revival stats (initial load only - filter changes handled by separate useEffect)
    const fetchRevivalStats = async (showTypeFilter: string = 'All') => {
      try {
        const filterParam = showTypeFilter !== 'All' ? `?show_type_filter=${showTypeFilter}` : '';
        const response = await fetch(`${API_URL}/revival_stats/${uploadId}${filterParam}`);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch revival stats: ${response.status}`);
        }

        const data = await response.json();
        setRevivalStats(data || []);
      } catch (err) {
        console.error('Error fetching revival stats:', err);
      } finally {
        fetchSeatSectionStats();
      }
    };

    // Fetch monthly stats
    const fetchMonthlyStats = async () => {
      try {
        const response = await fetch(`${API_URL}/monthly_stats/${uploadId}`);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch monthly stats: ${response.status}`);
        }

        const data = await response.json();
        setMonthlyStats(data || []);
      } catch (err) {
        console.error('Error fetching monthly stats:', err);
      } finally {
        // fetchRankedTicketPairs();
        fetchCityStats();
      }
    };

    // Fetch ranked ticket pairs
    // const fetchRankedTicketPairs = async () => {
    //   try {
    //     const response = await fetch(`${API_URL}/ranked_ticket_pairs/${uploadId}`);
        
    //     if (!response.ok) {
    //       throw new Error(`Failed to fetch ranked ticket pairs: ${response.status}`);
    //     }

    //     const data = await response.json();
    //     setRankedTicketPairs(data || []);
    //   } catch (err) {
    //     console.error('Error fetching ranked ticket pairs:', err);
    //   } finally {
    //     fetchCityStats();
    //   }
    // };

    // Fetch city stats
    const fetchCityStats = async () => {
      try {
        const response = await fetch(`${API_URL}/city_stats/${uploadId}`);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch city stats: ${response.status}`);
        }

        const data = await response.json();
        setCityStats(data || []);
      } catch (err) {
        console.error('Error fetching city stats:', err);
      } finally {
        fetchRevivalStats('All');
      }
    };

    // Fetch show type stats
    const fetchShowTypeStats = async (unique: boolean = false) => {
      try {
        const response = await fetch(`${API_URL}/show_type_stats/${uploadId}?unique=${unique}`);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch show type stats: ${response.status}`);
        }

        const data = await response.json();
        setShowTypeStats(data || []);
      } catch (err) {
        console.error('Error fetching show type stats:', err);
        // Don't set error state for show type stats, just log it
      } finally {
        fetchMonthlyStats();
      }
    };

    // Fetch classification stats (initial load only - filter changes handled by separate useEffect)
    const fetchClassificationStats = async (unique: boolean = false, showTypeFilter: string = 'All') => {
      try {
        const filterParam = showTypeFilter !== 'All' ? `&show_type_filter=${showTypeFilter}` : '';
        const response = await fetch(`${API_URL}/classification_stats/${uploadId}?unique=${unique}${filterParam}`);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch classification stats: ${response.status}`);
        }

        const data = await response.json();
        setClassificationStats(data || []);
      } catch (err) {
        console.error('Error fetching classification stats:', err);
        // Don't set error state for classification stats, just log it
      } finally {
        fetchShowTypeStats(false);
      }
    };

    // Fetch day of week stats
    const fetchDayOfWeekStats = async () => {
      try {
        const response = await fetch(`${API_URL}/day_of_week_stats/${uploadId}`);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch day of week stats: ${response.status}`);
        }

        const data = await response.json();
        setDayOfWeekStats(data || []);
      } catch (err) {
        console.error('Error fetching day of week stats:', err);
        // Don't set error state for day of week stats, just log it
      } finally {
        fetchClassificationStats(false, 'All');
      }
    };

    // Fetch people stats
    const fetchPeopleStats = async () => {
      try {
        const response = await fetch(`${API_URL}/people_stats/${uploadId}`);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch people stats: ${response.status}`);
        }

        const data = await response.json();
        setPeopleStats(data || []);
      } catch (err) {
        console.error('Error fetching people stats:', err);
        // Don't set error state for people stats, just log it
      } finally {
        fetchDayOfWeekStats();
      }
    };

    const fetchStats = async () => {
      try {
        const response = await fetch(`${API_URL}/stats/${uploadId}`);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch stats: ${response.status}`);
        }

        const data = await response.json();
        setStats(data);
      } catch (err) {
        console.error('Error fetching stats:', err);
        setError(err instanceof Error ? err.message : 'Failed to load stats');
       } finally {
         setLoading(false);
         fetchPeopleStats();
       }
     };

     fetchStats();
  }, [uploadId, API_URL]);

    // TOTAL SHOWS
    // const fetchTotalShows = async () => {
    //   try {
    //     const response = await fetch(`${API_URL}/total_shows/${uploadId}`);
        
    //     if (!response.ok) {
    //       throw new Error(`Failed to fetch total_shows: ${response.status}`);
    //     }

    //     const data = await response.json();
    //     console.log('Total shows data:', data);
    //     setTotalShows(data);
    //   } catch (err) {
    //     console.error('Error fetching total_shows:', err);
    //     setError(err instanceof Error ? err.message : 'Failed to load total_shows');
    //   } finally {
    //     setLoading(false);
    //   }
    // };
    // // fetchTotalShows();

    // // TOTAL SPENT
    // const fetchTotalSpent = async () => {
    //   try {
    //     const response = await fetch(`${API_URL}/total_spent/${uploadId}`);
        
    //     if (!response.ok) {
    //       throw new Error(`Failed to fetch total_spent: ${response.status}`);
    //     }

    //     const data = await response.json();
    //     console.log('Total spent data:', data);
    //     setTotalSpent(data);
    //   } catch (err) {
    //     console.error('Error fetching total_spent:', err);
    //     setError(err instanceof Error ? err.message : 'Failed to load total_spent');
    //   } finally {
    //     setLoading(false);
    //   }
    // };
    // // fetchTotalSpent();

    // // AVG PRICE
    // const fetchAvgPrice = async () => {
    //   try {
    //     const response = await fetch(`${API_URL}/avg_price/${uploadId}`);
        
    //     if (!response.ok) {
    //       throw new Error(`Failed to fetch avg_price: ${response.status}`);
    //     }

    //     const data = await response.json();
    //     console.log('Avg price data:', data);
    //     setAvgPrice(data);
    //   } catch (err) {
    //     console.error('Error fetching avg_price:', err);
    //     setError(err instanceof Error ? err.message : 'Failed to load avg_price');
    //   } finally {
    //     setLoading(false);
    //   }
    // };
    // fetchAvgPrice();

  const handleBackToUpload = async () => {
    try {
      // Clear server uploads and sessionStorage
      await fetch(`${API_URL}/clear_uploads`, {
        method: 'POST',
      });
      sessionStorage.removeItem('upload_id');
    } catch (err) {
      console.error('Error clearing data:', err);
      // Continue navigation even if clearing fails
    }
    router.push('/');
  };

  const handleDownloadSnapshot = async () => {
    if (!dashboardRef.current || isDownloading) return;
    
    setIsDownloading(true);
    
    try {
      // Always use light mode colors for download
      const bgColor = '#f9fafb';
      const textColor = '#111827';
      const subtextColor = '#6b7280';
      const lineColor = '#e5e7eb';
      
      // Wait a bit for any pending renders
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // First, capture just the dashboard content
      const dataUrl = await toPng(dashboardRef.current, {
        quality: 1.0,
        pixelRatio: 2,
        backgroundColor: bgColor,
        cacheBust: true,
        style: {
          margin: '0',
          padding: '0',
          backgroundColor: bgColor
        },
        filter: (node) => {
          // Exclude buttons from the snapshot
          if (node instanceof HTMLElement) {
            // Exclude the download button
            if (node.hasAttribute('data-download-btn')) {
              return false;
            }
            // Exclude the "Upload another file" button
            if (node.tagName === 'BUTTON' && node.textContent?.includes('Upload another file')) {
              return false;
            }
          }
          return true;
        }
      });
      
      // Create a new canvas to add branding
      const img = new Image();
      img.src = dataUrl;
      
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });
      
      // Create canvas with extra space for branding
      const canvas = document.createElement('canvas');
      const padding = 80;
      const brandingHeight = 100;
      canvas.width = img.width + (padding * 2);
      canvas.height = img.height + (padding * 2) + brandingHeight;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not get canvas context');
      
      // Fill background with light mode color
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Draw the captured dashboard
      ctx.drawImage(img, padding, padding);
      
      // Add branding
      const brandingY = img.height + padding + 40;
      
      // Draw separator line
      // ctx.strokeStyle = lineColor;
      // ctx.lineWidth = 2;
      // ctx.beginPath();
      // ctx.moveTo(padding, brandingY - 20);
      // ctx.lineTo(canvas.width - padding, brandingY - 20);
      // ctx.stroke();
      
      // Draw theatrestats text
      ctx.fillStyle = textColor;
      ctx.font = 'bold 48px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('theatrestats', canvas.width / 2, brandingY + 10);
      
      // Draw copyright text
      ctx.fillStyle = subtextColor;
      ctx.font = '24px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        `© ${new Date().getFullYear()} theatrestats. Created with theatrestats.vercel.app`,
        canvas.width / 2,
        brandingY + 45
      );
      
      // Convert to blob and download
      canvas.toBlob((blob) => {
        if (blob) {
          const timestamp = new Date().toISOString().split('T')[0];
          saveAs(blob, `theatrestats-${timestamp}.png`);
        }
        setIsDownloading(false);
      }, 'image/png');
      
    } catch (err) {
      console.error('Error creating snapshot:', err);
      alert('There was an error creating the snapshot. Please try again.');
      setIsDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800" ref={dashboardRef}>
        <div className="mb-8">
          <div className="w-full text-center">
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
              {userName ? `${userName}'s theatrestats` : 'theatrestats'}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              your show going numbers crunched
            </p>
          </div>
        </div>

        {loading && (
          <div className="flex justify-center items-center py-20">
            <svg
              className="animate-spin h-12 w-12 text-blue-600"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
          </div>
        )}

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 mb-6">
            <div className="flex items-center">
              <svg
                className="h-5 w-5 text-red-400 mr-3"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
              <div>
                <p className="text-red-800 dark:text-red-300 font-medium">{error}</p>
                {error.includes('No upload ID found') && (
                  <button
                    onClick={handleBackToUpload}
                    className="mt-2 text-sm text-red-600 dark:text-red-400 hover:underline"
                  >
                    Go to upload page
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 tracking-wide">
                  total number of shows
                </h3>
                <svg
                  className="h-8 w-8 text-blue-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                  />
                </svg>
              </div>
              {/* {totalShows && (<p className="text-3xl font-bold text-gray-900 dark:text-white">
                {totalShows?.toLocaleString() || 0}
              </p>)} */}
              <p className="text-3xl font-bold text-gray-900 dark:text-white">
                {stats.total_shows?.toLocaleString() || 0}
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 tracking-wide">
                  number of unique shows
                </h3>
                <svg
                  className="h-8 w-8 text-orange-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">
                {stats.unique_shows?.toLocaleString() || 0}
              </p>
            </div>

            {/* Most Seen Shows - moved from below */}
            {stats && stats.most_seen_shows.length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-start justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    you saw {stats.most_seen_shows.length > 1 ? 'each of these shows' : 'this show'} {stats.most_seen_shows.length > 0 ? stats.most_seen_shows[0].count : 0} times
                  </h3>
                  <div className="flex-shrink-0 ml-4">
                    <svg 
                      className="w-8 h-8 text-yellow-500 dark:text-yellow-400" 
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path 
                        strokeLinecap="round" 
                        strokeLinejoin="round" 
                        strokeWidth={2} 
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" 
                      />
                    </svg>
                  </div>
                </div>
                <p className="text-lg font-medium text-gray-700 dark:text-gray-300">
                  {stats.most_seen_shows.map((show, index) => (
                    <span key={show.name}>
                      {show.name}
                      {index < stats.most_seen_shows.length - 1 && ', '}
                    </span>
                  ))}
                </p>
              </div>
            )}

            {/* Total Time in Seat */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 tracking-wide">
                  total time in a seat
                </h3>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-medium ${timeDetailedMode ? 'text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-white'}`}>
                    mins
                  </span>
                  <button
                    type="button"
                    onClick={() => setTimeDetailedMode(!timeDetailedMode)}
                    className="relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-pink-500 focus:ring-offset-2 bg-pink-600"
                    role="switch"
                    aria-checked={timeDetailedMode}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        timeDetailedMode ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                  <span className={`text-xs font-medium ${timeDetailedMode ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>
                    days
                  </span>
                </div>
              </div>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">
                {stats.total_minutes ? formatMinutes(stats.total_minutes, timeDetailedMode) : '0'}
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 tracking-wide">
                  total damage to your wallet
                </h3>
                <svg
                  className="h-8 w-8 text-green-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              {/* {totalSpent && (<p className="text-3xl font-bold text-gray-900 dark:text-white">
                ${totalSpent?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
              </p>)} */}
              <p className="text-3xl font-bold text-gray-900 dark:text-white">
                ${stats.total_spent?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 tracking-wide">
                  average price per show
                </h3>
                <svg
                  className="h-8 w-8 text-purple-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                  />
                </svg>
              </div>
              {/* {avgPrice && (<p className="text-3xl font-bold text-gray-900 dark:text-white">
                ${avgPrice?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
              </p>)} */}
              <p className="text-3xl font-bold text-gray-900 dark:text-white">
                ${stats.avg_price?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
              </p>
            </div>

            {/* <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 tracking-wide">
                  unique people you brought
                </h3>
                <svg
                  className="h-8 w-8 text-pink-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
              </div>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">
                {stats.unique_people?.toLocaleString() || 0}
              </p>
            </div> */}
          </div>
        )}

        {/* Most Visited Theatres, Most Unique Shows Theatres, and Most Seen Shows */}
        {stats && (stats.most_visited_theatres.length > 0 || stats.most_unique_shows_theatres.length > 0 || stats.most_seen_shows.length > 0) && (
          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">          
            {/* Most Visited Theatres */}
            {stats.most_visited_theatres.length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  you visited {stats.most_visited_theatres.length > 1 ? 'each of these theatres' : 'this theatre'} the most ({stats.most_visited_theatres.length > 0 ? stats.most_visited_theatres[0].count : 0} {stats.most_visited_theatres.length > 0 && stats.most_visited_theatres[0].count === 1 ? 'visit' : 'visits'})
                </h3>
                <div className="space-y-4">
                  {stats.most_visited_theatres.map((theatre, theatreIndex) => (
                    <div key={theatre.name}>
                      <p className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                        {theatre.name}
                      </p>
                      {theatre.shows && theatre.shows.length > 0 && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Shows: {theatre.shows.join(', ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Unique Theatres Visited - moved from above */}
            {stats && (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 tracking-wide">
                    unique theatres visited
                  </h3>
                  <svg
                    className="h-8 w-8 text-indigo-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                    />
                  </svg>
                </div>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {stats.unique_theatres?.toLocaleString() || 0}
                </p>
              </div>
            )}

            {/* Theatre with Most Unique Shows */}
            {stats.most_unique_shows_theatres.length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  {stats.most_unique_shows_theatres.length > 1 ? 'these theatres' : 'this theatre'} gave you the most variety ({stats.most_unique_shows_theatres.length > 0 ? stats.most_unique_shows_theatres[0].count : 0} {stats.most_unique_shows_theatres.length > 0 && stats.most_unique_shows_theatres[0].count === 1 ? 'unique show' : 'unique shows'})
                </h3>
                <div className="space-y-4">
                  {stats.most_unique_shows_theatres.map((theatre, theatreIndex) => (
                    <div key={theatre.name}>
                      <p className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                        {theatre.name}
                      </p>
                      {theatre.shows && theatre.shows.length > 0 && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Shows: {theatre.shows.join(', ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Word Clouds */}
        {peopleStats.length > 0 && (
          <div className="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* People Word Cloud */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                your theatre crew of {peopleStats.length}
              </h2>
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                <WordCloud data={peopleStats} />
              </div>
            </div>

            {/* Row Stats Panel */}
            {rowStats.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                  your most sat rows
                </h2>
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                  <WordCloud data={rowStats.map(r => ({ name: r.row, count: r.count }))} />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Monthly Distribution and Day of Week Stats - Side by Side */}
        {(monthlyStats.length > 0 || dayOfWeekStats.length > 0) && (
          <div className="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Monthly Distribution */}
            {monthlyStats.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    your theatre going by month
                  </h2>
                  <select
                    value={monthlyYearFilter}
                    onChange={(e) => setMonthlyYearFilter(e.target.value)}
                    className="block rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white text-xs px-2 py-1"
                  >
                    <option value="All">All Years</option>
                    {Array.from(new Set(monthlyStats.map(m => m.year)))
                      .sort((a, b) => a - b)
                      .map(year => (
                        <option key={year} value={year.toString()}>{year}</option>
                      ))}
                  </select>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                  {/* <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Number of shows seen each month
                  </p> */}
                  <div className="overflow-x-auto pb-4">
                    {(() => {
                      // Filter data by selected year or aggregate all years
                      let filteredStats = monthlyStats;
                      let aggregatedData: Array<{year_month: string; year: number; month: number; count: number}>;
                      
                      if (monthlyYearFilter === 'All') {
                        // Aggregate by month across all years
                        const monthMap = new Map<number, number>();
                        monthlyStats.forEach(m => {
                          const currentCount = monthMap.get(m.month) || 0;
                          monthMap.set(m.month, currentCount + m.count);
                        });
                        
                        // Create aggregated data for all 12 months
                        aggregatedData = Array.from({ length: 12 }, (_, i) => ({
                          year_month: `all-${i + 1}`,
                          year: 0, // Use 0 to indicate "all years"
                          month: i + 1,
                          count: monthMap.get(i + 1) || 0
                        }));
                      } else {
                        // Filter by selected year
                        const selectedYear = parseInt(monthlyYearFilter);
                        filteredStats = monthlyStats.filter(m => m.year === selectedYear);
                        
                        // Fill in missing months for the selected year
                        const monthMap = new Map<number, number>();
                        filteredStats.forEach(m => {
                          monthMap.set(m.month, m.count);
                        });
                        
                        aggregatedData = Array.from({ length: 12 }, (_, i) => ({
                          year_month: `${selectedYear}-${i + 1}`,
                          year: selectedYear,
                          month: i + 1,
                          count: monthMap.get(i + 1) || 0
                        }));
                      }

                      const completeData = aggregatedData;

                      // Month names for display
                      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

                      const maxCount = Math.max(...completeData.map(m => m.count), 1);
                      const chartHeight = 280;
                      const chartWidth = 600; // Fixed width since we always show 12 months
                      const padding = { top: 20, right: 20, bottom: 60, left: 40 };
                      const plotWidth = chartWidth - padding.left - padding.right;
                      const plotHeight = chartHeight - padding.top - padding.bottom;

                      // Calculate points for line
                      const points = completeData.map((monthData, index) => {
                        const x = padding.left + (index / (completeData.length - 1 || 1)) * plotWidth;
                        const y = padding.top + plotHeight - (monthData.count / maxCount) * plotHeight;
                        return { x, y, ...monthData };
                      });

                      // Create path for line
                      const pathData = points.map((point, index) => 
                        `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`
                      ).join(' ');

                      return (
                        <div style={{ minWidth: `${chartWidth}px` }}>
                          <svg width={chartWidth} height={chartHeight + 80} className="overflow-visible">
                            {/* Grid lines */}
                            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                              const y = padding.top + plotHeight - (ratio * plotHeight);
                              const value = Math.round(ratio * maxCount);
                              return (
                                <g key={ratio}>
                                  <line
                                    x1={padding.left}
                                    y1={y}
                                    x2={padding.left + plotWidth}
                                    y2={y}
                                    stroke="#e5e7eb"
                                    strokeWidth="1"
                                    strokeDasharray="4,4"
                                    className="dark:stroke-gray-700"
                                  />
                                  <text
                                    x={padding.left - 10}
                                    y={y + 4}
                                    textAnchor="end"
                                    className="text-xs fill-gray-500 dark:fill-gray-400"
                                  >
                                    {value}
                                  </text>
                                </g>
                              );
                            })}

                            {/* Area under line */}
                            <path
                              d={`${pathData} L ${padding.left + plotWidth} ${padding.top + plotHeight} L ${padding.left} ${padding.top + plotHeight} Z`}
                              fill="url(#gradient)"
                              opacity="0.2"
                            />
                            <defs>
                              <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                                <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.3" />
                                <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
                              </linearGradient>
                            </defs>

                            {/* Line */}
                            <path
                              d={pathData}
                              fill="none"
                              stroke="#3B82F6"
                              strokeWidth="3"
                              className="dark:stroke-blue-400"
                            />

                            {/* Data points and labels */}
                            {points.map((point, index) => {
                              const monthName = monthNames[point.month - 1];
                              const isZero = point.count === 0;
                              return (
                                <g key={point.year_month} className="group">
                                  {/* Hover area - larger invisible circle for easier hovering */}
                                  <circle
                                    cx={point.x}
                                    cy={point.y}
                                    r="12"
                                    fill="transparent"
                                    className="cursor-pointer"
                                  />
                                  {/* Data point */}
                                  <circle
                                    cx={point.x}
                                    cy={point.y}
                                    r={isZero ? "5" : "4"}
                                    fill={isZero ? "#9ca3af" : "#3B82F6"}
                                    stroke={isZero ? "#6b7280" : "none"}
                                    strokeWidth={isZero ? "1" : "0"}
                                    className={isZero ? "dark:fill-gray-500 dark:stroke-gray-400" : "dark:fill-blue-400"}
                                  />
                                  {/* Month label */}
                                  <text
                                    x={point.x}
                                    y={chartHeight + 20}
                                    textAnchor="middle"
                                    className={`text-xs ${isZero ? 'fill-gray-500 dark:fill-gray-500' : 'fill-gray-600 dark:fill-gray-400'}`}
                                  >
                                    {monthName}
                                  </text>
                                  {/* Year label (only show when filtering by specific year, and only for January) */}
                                  {monthlyYearFilter !== 'All' && point.month === 1 && (
                                    <text
                                      x={point.x}
                                      y={chartHeight + 40}
                                      textAnchor="middle"
                                      className="text-xs fill-gray-500 dark:fill-gray-500 font-medium"
                                    >
                                      {point.year}
                                    </text>
                                  )}
                                  {/* Tooltip on hover */}
                                  <g className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                    {(() => {
                                      // Position tooltip above or below based on point position
                                      // If point is in top 30% of chart, show tooltip below
                                      const showBelow = point.y < (padding.top + plotHeight * 0.3);
                                      const tooltipY = showBelow ? point.y + 50 : point.y - 40;
                                      const arrowY = showBelow ? point.y + 30 : point.y - 12;
                                      const arrowPoints = showBelow 
                                        ? `${point.x - 6},${arrowY} ${point.x + 6},${arrowY} ${point.x},${arrowY + 6}`
                                        : `${point.x - 6},${arrowY} ${point.x + 6},${arrowY} ${point.x},${arrowY - 6}`;
                                      
                                      return (
                                        <>
                                          <rect
                                            x={point.x - 35}
                                            y={tooltipY - 14}
                                            width="70"
                                            height="28"
                                            rx="6"
                                            fill="#1f2937"
                                            stroke="#374151"
                                            strokeWidth="1"
                                            className="dark:fill-gray-800 dark:stroke-gray-600"
                                          />
                                          <text
                                            x={point.x}
                                            y={tooltipY + 4}
                                            textAnchor="middle"
                                            className="text-xs fill-white font-semibold"
                                          >
                                            {point.count} {point.count === 1 ? 'show' : 'shows'}
                                          </text>
                                          {/* Tooltip arrow */}
                                          <polygon
                                            points={arrowPoints}
                                            fill="#1f2937"
                                            className="dark:fill-gray-800"
                                          />
                                        </>
                                      );
                                    })()}
                                  </g>
                                </g>
                              );
                            })}
                          </svg>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}

            {/* Day of Week Stats Section */}
            {dayOfWeekStats.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                  your theatre going by day of the week
                </h2>
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                  <div className="flex items-end justify-between gap-2" style={{ height: '256px' }}>
                    {dayOfWeekStats.map((item) => {
                      const maxCount = Math.max(...dayOfWeekStats.map(d => d.count), 1);
                      const percentage = maxCount > 0 ? (item.count / maxCount) * 100 : 0;
                      const barHeight = `${percentage}%`;
                      
                      return (
                        <div key={item.day} className="flex-1 flex flex-col items-center justify-end gap-2 h-full">
                          <div className="w-full flex flex-col items-end justify-end" style={{ height: '100%' }}>
                            <div 
                              className="w-full bg-blue-600 dark:bg-blue-500 rounded-t transition-all duration-500"
                              style={{ 
                                height: barHeight,
                                minHeight: item.count > 0 ? '4px' : '0px'
                              }}
                            />
                          </div>
                          <div className="text-center mt-2">
                            <div className="text-sm font-semibold text-gray-900 dark:text-white">
                              {item.count}
                            </div>
                            <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                              {item.day}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Classification and Show Type Stats Section */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Classification Stats */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  basic or niche?
                </h2>
                <div className="flex items-center gap-3">
                  <select
                    value={classificationShowTypeFilter}
                    onChange={(e) => setClassificationShowTypeFilter(e.target.value)}
                    className="block rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white text-sm px-3 py-1"
                  >
                    <option value="All">All</option>
                    <option value="Play">Plays</option>
                    <option value="Musical">Musicals</option>
                  </select>
                  <span className={`text-sm font-medium ${!classificationUniqueMode ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>
                    Including Repeats
                  </span>
                  <button
                    type="button"
                    onClick={() => setClassificationUniqueMode(!classificationUniqueMode)}
                    className="relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 bg-purple-600"
                    role="switch"
                    aria-checked={classificationUniqueMode}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        classificationUniqueMode ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                  <span className={`text-sm font-medium ${classificationUniqueMode ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>
                    Unique Shows
                  </span>
                </div>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                {classificationStats.length > 0 ? (
                  <div className="space-y-4">
                    {classificationStats.map((item, index) => (
                      <div
                        key={item.classification}
                        className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700 last:border-b-0"
                      >
                        <div className="flex items-center">
                          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center mr-4">
                            <span className="text-purple-600 dark:text-purple-400 font-semibold text-sm">
                              {index + 1}
                            </span>
                          </div>
                          <span className="text-lg font-medium text-gray-900 dark:text-white">
                            {item.classification}
                          </span>
                        </div>
                        <div className="flex items-center">
                          <span className="text-lg font-semibold text-gray-700 dark:text-gray-300 mr-2">
                            {item.count}
                          </span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">
                            {item.count === 1 ? 'show' : 'shows'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-center py-12">
                    <p className="text-gray-500 dark:text-gray-400 text-sm">No data found</p>
                  </div>
                )}
              </div>
            </div>

            {/* Show Type Stats */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  pick your medium
                </h2>
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-medium ${!showTypeUniqueMode ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>
                    Including Repeats
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      const newMode = !showTypeUniqueMode;
                      setShowTypeUniqueMode(newMode);
                      try {
                        const response = await fetch(`${API_URL}/show_type_stats/${uploadId}?unique=${newMode}`);
                        if (response.ok) {
                          const data = await response.json();
                          setShowTypeStats(data || []);
                        }
                      } catch (err) {
                        console.error('Error fetching show type stats:', err);
                      }
                    }}
                    className="relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 bg-green-600"
                    role="switch"
                    aria-checked={showTypeUniqueMode}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        showTypeUniqueMode ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                  <span className={`text-sm font-medium ${showTypeUniqueMode ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>
                    Unique Shows
                  </span>
                </div>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                {showTypeStats.length > 0 ? (
                  <div className="space-y-4">
                    {showTypeStats.map((item, index) => (
                      <div
                        key={item.show_type}
                        className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700 last:border-b-0"
                      >
                        <div className="flex items-center">
                          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center mr-4">
                            <span className="text-green-600 dark:text-green-400 font-semibold text-sm">
                              {index + 1}
                            </span>
                          </div>
                          <span className="text-lg font-medium text-gray-900 dark:text-white">
                            {item.show_type}
                          </span>
                        </div>
                        <div className="flex items-center">
                          <span className="text-lg font-semibold text-gray-700 dark:text-gray-300 mr-2">
                            {item.count}
                          </span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">
                            {item.count === 1 ? 'show' : 'shows'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-center py-12">
                    <p className="text-gray-500 dark:text-gray-400 text-sm">No data found</p>
                  </div>
                )}
              </div>
            </div>
          </div>

        {/* Pie Charts - All in One Row */}
        <div className="mt-12">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Seat Section Stats - Pie Chart */}
              {seatSectionStats.length > 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 text-center">
                    where did you sit?
                  </h3>
                  <div className="flex flex-col items-center justify-center gap-4">
                    <PieChart 
                      data={seatSectionStats.map(item => ({ label: item.seat_section, count: item.count }))}
                      colors={['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4']}
                      size={200}
                    />
                    <div className="space-y-2 w-full">
                      {seatSectionStats.map((item, index) => {
                        const total = seatSectionStats.reduce((sum, i) => sum + i.count, 0);
                        const percentage = ((item.count / total) * 100).toFixed(1);
                        const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4'];
                        return (
                          <div key={item.seat_section} className="flex items-center gap-3">
                            <div 
                              className="w-4 h-4 rounded-full flex-shrink-0" 
                              style={{ backgroundColor: colors[index % colors.length] }}
                            />
                            <span className="text-sm font-medium text-gray-900 dark:text-white">
                              {item.seat_section}
                            </span>
                            <span className="text-sm text-gray-600 dark:text-gray-400 ml-auto">
                              ({item.count} - {percentage}%)
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Revival Stats - Pie Chart */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-center mb-4">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mr-3">
                    is it a revival?
                  </h3>
                  <select
                    value={revivalShowTypeFilter}
                    onChange={(e) => setRevivalShowTypeFilter(e.target.value)}
                    className="block rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white text-xs px-2 py-1"
                  >
                    <option value="All">All</option>
                    <option value="Play">Plays</option>
                    <option value="Musical">Musicals</option>
                  </select>
                </div>
                {revivalStats.length > 0 ? (
                  <div className="flex flex-col items-center justify-center gap-4">
                    <PieChart 
                      data={revivalStats.map(item => ({ label: item.revival, count: item.count }))}
                      colors={['#10B981', '#EF4444']}
                      size={200}
                    />
                    <div className="space-y-2 w-full">
                      {revivalStats.map((item, index) => {
                        const total = revivalStats.reduce((sum, i) => sum + i.count, 0);
                        const percentage = ((item.count / total) * 100).toFixed(1);
                        const colors = ['#10B981', '#EF4444'];
                        return (
                          <div key={item.revival} className="flex items-center gap-3">
                            <div 
                              className="w-4 h-4 rounded-full flex-shrink-0" 
                              style={{ backgroundColor: colors[index % colors.length] }}
                            />
                            <span className="text-sm font-medium text-gray-900 dark:text-white">
                              {item.revival}
                            </span>
                            <span className="text-sm text-gray-600 dark:text-gray-400 ml-auto">
                              ({item.count} - {percentage}%)
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center py-12">
                    <p className="text-gray-500 dark:text-gray-400 text-sm">No data found</p>
                  </div>
                )}
              </div>

              {/* City Stats - Pie Chart */}
              {cityStats.length > 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 text-center">
                    where was the show?
                  </h3>
                  <div className="flex flex-col items-center justify-center gap-4">
                    <PieChart 
                      data={cityStats.map(item => ({ label: item.city, count: item.count }))}
                      colors={['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1']}
                      size={200}
                    />
                    <div className="space-y-2 w-full max-h-64 overflow-y-auto">
                      {cityStats.map((item, index) => {
                        const total = cityStats.reduce((sum, i) => sum + i.count, 0);
                        const percentage = ((item.count / total) * 100).toFixed(1);
                        const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1'];
                        return (
                          <div key={item.city} className="flex items-center gap-3">
                            <div 
                              className="w-4 h-4 rounded-full flex-shrink-0" 
                              style={{ backgroundColor: colors[index % colors.length] }}
                            />
                            <span className="text-sm font-medium text-gray-900 dark:text-white">
                              {item.city}
                            </span>
                            <span className="text-sm text-gray-600 dark:text-gray-400 ml-auto">
                              ({item.count} - {percentage}%)
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

        {/* Ranked Ticket Pairs */}
{/*         
        {rankedTicketPairs.length > 0 && (
          <div className="mt-12">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                  ranked ticket pairs
                </h2>
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Your most common combinations of ticket type and purchase method, ranked by frequency
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {rankedTicketPairs.map((pair, index) => (
                      <div
                        key={`${pair.ticket_type}-${pair.purchase_method}`}
                        className="aspect-square flex flex-col items-center justify-center p-4 rounded-lg border-2 border-gray-200 dark:border-gray-700 hover:border-blue-500 dark:hover:border-blue-400 hover:shadow-lg transition-all bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 relative group"
                      >
                        // Rank Badge
                        <div className="absolute top-2 left-2 w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-md">
                          <span className="text-white font-bold text-xs">
                            {index + 1}
                          </span>
                        </div>
                        
                        // Content
                        <div className="flex flex-col items-center justify-center gap-2 w-full h-full">
                          <div className="px-2 py-1 rounded-md bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 font-semibold text-xs text-center w-full">
                            {pair.ticket_type}
                          </div>
                          <span className="text-gray-400 dark:text-gray-500 text-xs">×</span>
                          <div className="px-2 py-1 rounded-md bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 font-semibold text-xs text-center w-full">
                            {pair.purchase_method}
                          </div>
                          <div className="mt-2 flex flex-col items-center">
                            <span className="text-xl font-bold text-gray-900 dark:text-white">
                              {pair.count}
                            </span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              {pair.count === 1 ? 'time' : 'times'}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
          </div>
        )}
 */}

        {/* Bottom buttons */}
        <div className="mt-12 flex flex-col sm:flex-row sm:relative items-center justify-between gap-4 px-4">
          <button
            onClick={handleBackToUpload}
            className="inline-flex items-center text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium transition-colors"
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
            Upload another file
          </button>

          <button
            onClick={handleDownloadSnapshot}
            disabled={isDownloading || loading}
            data-download-btn
            title={isDownloading ? "Creating snapshot..." : "Download snapshot"}
            className="inline-flex items-center justify-center w-12 h-12 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-blue-500 dark:hover:bg-blue-600 shadow-lg sm:absolute sm:left-1/2 sm:transform sm:-translate-x-1/2"
          >
            {isDownloading ? (
              <svg
                className="animate-spin h-6 w-6 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
            ) : (
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
            )}
          </button>

          {/* Invisible spacer to balance the layout on larger screens */}
          <div className="hidden sm:block w-40"></div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

