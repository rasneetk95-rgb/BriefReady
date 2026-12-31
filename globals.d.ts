/// <reference types="next" />
/// <reference types="next/image-types/global" />
/// <reference path="./.next/types/routes.d.ts" />

declare module "*.css" {
  const content: { [className: string]: string };
  export default content;
}
