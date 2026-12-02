import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { AuthContext } from './AuthContext.jsx';

const STORAGE_KEY = 'readingList';

function userStorageKey(userId) {
  return `readingList:user:${userId}`;
}

function readList(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mergeUniqueBooks(baseList, incomingList) {
  const seen = new Set(baseList.map((b) => b.id));
  const merged = [...baseList];
  for (const book of incomingList) {
    if (book && book.id !== undefined && !seen.has(book.id)) {
      seen.add(book.id);
      merged.push(book);
    }
  }
  return merged;
}

export function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK': {
      const book = action.payload;
      if (!book || state.some((item) => item.id === book.id)) {
        return state;
      }
      return [...state, book];
    }
    case 'REMOVE_BOOK': {
      const id = typeof action.payload === 'object' ? action.payload?.id : action.payload;
      return state.filter((item) => item.id !== id);
    }
    case 'CLEAR_LIST':
      return [];
    case 'MERGE_LIST':
      return mergeUniqueBooks(state, action.payload ?? []);
    case 'SET_LIST':
      return Array.isArray(action.payload) ? action.payload : [];
    default:
      return state;
  }
}

function initReadingList(userId) {
  if (userId) {
    const accountList = readList(userStorageKey(userId));
    if (accountList.length > 0) return accountList;
  }
  return readList(STORAGE_KEY);
}

export const ReadingListContext = createContext(null);

export function ReadingListProvider({ children }) {
  const auth = useContext(AuthContext);
  const userId = auth?.user?.id ?? null;
  const prevUserIdRef = useRef(userId);

  const [items, dispatch] = useReducer(readingListReducer, userId, initReadingList);

  // Persist active reading list to localStorage (and per-user key when signed in).
  useEffect(() => {
    try {
      const serialized = JSON.stringify(items);
      localStorage.setItem(STORAGE_KEY, serialized);
      if (userId) {
        localStorage.setItem(userStorageKey(userId), serialized);
      }
    } catch {
      // Ignore storage quota / private-mode errors.
    }
  }, [items, userId]);

  // Reset active session list on logout while preserving the user's saved list.
  useEffect(() => {
    const prevUserId = prevUserIdRef.current;
    prevUserIdRef.current = userId;
    if (prevUserId && !userId) {
      localStorage.removeItem(STORAGE_KEY);
      dispatch({ type: 'CLEAR_LIST' });
    }
  }, [userId]);

  const addBook = useCallback((book) => {
    dispatch({ type: 'ADD_BOOK', payload: book });
  }, []);

  const removeBook = useCallback((id) => {
    dispatch({ type: 'REMOVE_BOOK', payload: id });
  }, []);

  const clearList = useCallback(() => {
    dispatch({ type: 'CLEAR_LIST' });
  }, []);

  // Stretch: merge guest localStorage reading list into the authenticated account on login.
  const mergeGuestList = useCallback((targetUserId) => {
    const guestList = readList(STORAGE_KEY);
    const accountList = readList(userStorageKey(targetUserId));
    const merged = mergeUniqueBooks(accountList, guestList);
    try {
      const serialized = JSON.stringify(merged);
      localStorage.setItem(userStorageKey(targetUserId), serialized);
      localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // Ignore storage errors.
    }
    dispatch({ type: 'SET_LIST', payload: merged });
  }, []);

  const hasBook = useCallback(
    (id) => items.some((item) => item.id === id),
    [items],
  );

  const value = useMemo(
    () => ({
      items,
      count: items.length,
      dispatch,
      addBook,
      removeBook,
      clearList,
      hasBook,
      mergeGuestList,
    }),
    [items, addBook, removeBook, clearList, hasBook, mergeGuestList],
  );

  return <ReadingListContext.Provider value={value}>{children}</ReadingListContext.Provider>;
}

export function useReadingList() {
  const ctx = useContext(ReadingListContext);
  if (!ctx) {
    throw new Error('useReadingList must be used within a ReadingListProvider');
  }
  return ctx;
}
