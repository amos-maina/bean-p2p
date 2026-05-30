import { useAppContext } from '../context/AppContext';

/** Thin hook so components only import what they need from context. */
export const useTheme = () => {
  const { theme, toggleTheme } = useAppContext();
  return { theme, toggleTheme };
};
