import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { FixedSizeList as List } from 'react-window';
import { motion } from 'framer-motion';
import { Event } from '../types';

interface EventStreamProps {
  maxHeight?: string;
  initialEvents?: Event[];
  liveEvents?: Event[]; // Real-time events from parent
}

const EVENT_ICONS: Record<string, string> = {
  ProcessCreate: '⚙️',
  NetworkConnect: '🌐',
  FileCreate: '📄',
  RegistrySetValue: '📝',
  ProcessAccess: '🔓',
  CreateRemoteThread: '🧵',
  DNSQuery: '🔍',
  ImageLoad: '🖼️',
  WmiEvent: '📡',
  ScheduledTask: '⏰',
  PipeEvent: '🔀',
};

const EVENT_COLORS: Record<string, string> = {
  ProcessCreate: '#3b82f6',
  NetworkConnect: '#06b6d4',
  FileCreate: '#10b981',
  RegistrySetValue: '#eab308',
  ProcessAccess: '#ef4444',
  CreateRemoteThread: '#a855f7',
  DNSQuery: '#ec4899',
  ImageLoad: '#8b5cf6',
  WmiEvent: '#f59e0b',
  ScheduledTask: '#6366f1',
  PipeEvent: '#14b8a6',
};

const EventStream: React.FC<EventStreamProps> = ({ 
  maxHeight = 'calc(100vh - 200px)', 
  initialEvents = [],
  liveEvents = []
}) => {
  const [events, setEvents] = useState<Event[]>(initialEvents);
  const [filter, setFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isPaused, setIsPaused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [listHeight, setListHeight] = useState(400);
  const prevEventsLengthRef = useRef(0);

  // Merge initial events with live events
  useEffect(() => {
    if (liveEvents.length > 0) {
      // New live events received - prepend them with animation
      setEvents(prev => {
        const newEvents = liveEvents.filter(
          le => !prev.some(prevEvent => prevEvent.id === le.id)
        );
        if (newEvents.length > 0) {
          return [...newEvents, ...prev].slice(0, 500);
        }
        return prev;
      });
    }
  }, [liveEvents]);

  // Use initial events if no live events yet
  useEffect(() => {
    if (initialEvents.length > 0 && events.length === 0) {
      setEvents(initialEvents);
    }
  }, [initialEvents]);

  // Calculate dynamic height based on container
  useEffect(() => {
    const updateHeight = () => {
      if (containerRef.current) {
        const containerHeight = containerRef.current.clientHeight;
        const calculatedHeight = Math.max(300, containerHeight - 180);
        setListHeight(calculatedHeight);
      }
    };

    updateHeight();
    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, []);

  // Filter events
  const filteredEvents = useMemo(() => {
    return events.filter(event => {
      const matchesFilter = filter === 'all' || event.event_type === filter;
      const matchesSearch = !searchQuery || 
        event.process_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.command_line?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.event_type.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.computer?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [events, filter, searchQuery]);

  const handlePause = () => {
    setIsPaused(prev => !prev);
  };

  const handleClear = () => {
    setEvents([]);
  };

  const getEventIcon = (eventType: string) => EVENT_ICONS[eventType] || '📋';
  const getEventColor = (eventType: string) => EVENT_COLORS[eventType] || '#6b7280';

  // Track new events for animation
  const [newEventIds, setNewEventIds] = useState<Set<string>>(new Set());

  // Check for new events
  useEffect(() => {
    if (events.length > prevEventsLengthRef.current) {
      const newCount = events.length - prevEventsLengthRef.current;
      const newIds = new Set(events.slice(0, newCount).map(e => String(e.id || Math.random())));
      setNewEventIds(newIds);
      
      // Clear new event highlight after animation
      setTimeout(() => setNewEventIds(new Set<string>()), 1000);
    }
    prevEventsLengthRef.current = events.length;
  }, [events.length]);

  // Render each row in the virtualized list
  const Row = useCallback(({ index, style }: { index: number; style: React.CSSProperties }) => {
    const event = filteredEvents[index];
    const color = getEventColor(event.event_type);
    const isNew = newEventIds.has(String(event.id));

    return (
      <div style={style} className="px-2">
        <motion.div
          initial={isNew ? { opacity: 0, x: -50, backgroundColor: 'rgba(6, 182, 212, 0.3)' } : false}
          animate={isNew ? { 
            opacity: 1, 
            x: 0, 
            backgroundColor: 'transparent' 
          } : {}}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="event-item group"
        >
          <div className="flex items-start gap-3 p-3 rounded-lg bg-soc-surface hover:bg-soc-darker transition-colors">
            {/* Icon */}
            <motion.div
              whileHover={{ scale: 1.2, rotate: 5 }}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-lg flex-shrink-0"
              style={{
                background: `${color}22`,
                border: `1px solid ${color}44`,
              }}
            >
              {getEventIcon(event.event_type)}
            </motion.div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <motion.span
                  className="text-xs font-semibold"
                  style={{ color }}
                >
                  {event.event_type}
                </motion.span>
                <span className="text-[10px] text-gray-500 flex-shrink-0">
                  {new Date(event.timestamp).toLocaleTimeString()}
                </span>
              </div>

              {event.process_name && (
                <p className="text-sm text-white font-mono truncate group-hover:text-cyan-400 transition-colors">
                  {event.process_name}
                </p>
              )}

              {event.command_line && (
                <p 
                  className="text-xs text-gray-400 truncate mt-1" 
                  title={event.command_line}
                >
                  {event.command_line}
                </p>
              )}

              {/* Additional details */}
              <div className="flex items-center gap-3 mt-2 text-[10px] text-gray-500">
                {event.computer && (
                  <span className="flex items-center gap-1">
                    🖥️ {event.computer}
                  </span>
                )}
                {event.user && (
                  <span className="flex items-center gap-1">
                    👤 {event.user}
                  </span>
                )}
                {event.event_id && (
                  <span className="font-mono">ID: {event.event_id}</span>
                )}
              </div>
            </div>

            {/* Severity indicator for suspicious events */}
            {['ProcessAccess', 'CreateRemoteThread', 'NetworkConnect'].includes(event.event_type) && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse flex-shrink-0 mt-2"
              />
            )}
          </div>
        </motion.div>
      </div>
    );
  }, [filteredEvents, newEventIds]);

  return (
    <div className="h-full flex flex-col overflow-hidden" style={{ maxHeight }} ref={containerRef}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3 pb-3 border-b border-soc-border">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center">
            <svg className="w-4 h-4 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">Live Events</h2>
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <span>{filteredEvents.length} events</span>
              {!isPaused && (
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                  Live
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handlePause}
            className={`p-1.5 rounded-lg transition-colors ${
              isPaused 
                ? 'bg-yellow-500/20 text-yellow-400' 
                : 'text-gray-400 hover:text-white'
            }`}
            title={isPaused ? 'Resume' : 'Pause'}
          >
            {isPaused ? (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleClear}
            className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 transition-colors"
            title="Clear"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </motion.button>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="mb-3 space-y-2">
        <div className="relative">
          <svg className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search events..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-soc pl-9 py-2 text-sm"
          />
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="select-soc py-2 text-sm"
        >
          <option value="all">All Events</option>
          <option value="ProcessCreate">Process Creation</option>
          <option value="NetworkConnect">Network Connection</option>
          <option value="ProcessAccess">Process Access</option>
          <option value="RegistrySetValue">Registry Modification</option>
          <option value="FileCreate">File Creation</option>
          <option value="CreateRemoteThread">Remote Thread</option>
          <option value="DNSQuery">DNS Query</option>
          <option value="ImageLoad">Image Load</option>
        </select>
      </div>

      {/* Event List */}
      <div className="flex-1 overflow-hidden">
        {filteredEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 py-8">
            <svg className="w-10 h-10 mb-3 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-sm">No events yet</p>
            <p className="text-xs text-gray-500 mt-1">Waiting for events...</p>
          </div>
        ) : (
          <div className="h-full overflow-y-auto pr-2 -mr-2 scrollbar-thin">
            <List
              height={listHeight}
              itemCount={filteredEvents.length}
              itemSize={90}
              width="100%"
            >
              {Row}
            </List>
          </div>
        )}
      </div>
    </div>
  );
};

export default EventStream;
