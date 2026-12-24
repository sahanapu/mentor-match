import { useToast } from '../components/ui/Toast';

/**
 * For a button whose action is not written yet. Pass the server function it should call, so
 * pressing it says what is missing. Run `grep -rn "unfinished(" src` for the full list. Once
 * nothing uses this, delete it. docs/team/mustafa.md shows how to replace one.
 */
export function useUnfinished() {
  const toast = useToast();
  return (serverFunction: string) => toast(`Not hooked up yet: ${serverFunction}`, 'error');
}
