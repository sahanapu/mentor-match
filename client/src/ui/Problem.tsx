/** An error message that screen readers announce. */
export const Problem = ({ text }: { text: string }) =>
  text ? (
    <p className="problem" role="alert">
      {text}
    </p>
  ) : null;
