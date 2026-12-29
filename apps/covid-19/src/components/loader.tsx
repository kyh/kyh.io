import ContentLoader from "react-content-loader";
import type { IContentLoaderProps } from "react-content-loader";

export const Loader = ({ children, ...rest }: IContentLoaderProps) => (
  <ContentLoader
    backgroundColor="var(--color-gray-800)"
    foregroundColor="var(--color-gray-700)"
    {...rest}
  >
    {children}
  </ContentLoader>
);
