export default function Card({ className = "", children, ...rest }) {
  return (
    <div
      className={`card transition-shadow hover:shadow-md dark:hover:shadow-lg dark:hover:shadow-slate-900/50 ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
