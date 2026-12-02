import Image from "next/image";
import logo from "../../../public/othila-logo.png";

/** The official OTHILA Academy logo. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <Image
      src={logo}
      alt="Logo OTHILA Academy"
      className={className ? `${className} object-contain` : "object-contain"}
    />
  );
}
