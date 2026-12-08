import { twMerge } from "tailwind-merge";

type Props = React.ComponentProps<"button"> & {
  variant?: keyof typeof variants;
  isLoading?: boolean;
};

const variants = {
  primary:
    "bg-accent text-primary-foreground hover:bg-accent/95 disabled:bg-[#6B6B78]/70",
  secondary: "bg-transparent text-accent disabled:text-accent/70",
  ghost: "bg-transparent text-accent disabled:text-[#6B6B78]/70",
};

export function Button({
  children,
  variant = "primary",
  isLoading = false,
  className,
  disabled,
  ...rest
}: Props) {
  const variantButton = variants[variant];
  return (
    <>
      <button
        disabled={isLoading || disabled}
        className={twMerge(
          `w-full flex items-center justify-center gap-2 p-3 rounded-xl text-[14px] cursor-pointer font-bold disabled:cursor-not-allowed  ${variantButton}`,
          className,
        )}
        {...rest}
      >
        {children}
      </button>
    </>
  );
}
