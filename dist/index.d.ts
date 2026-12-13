export declare const VERSION = "1.0.0";
export type IsotopeChoice = {
    filter?: Record<string, string | string[]>;
    search?: string;
    sort?: string;
};
export declare function initIsotope(): () => void;
export declare function filterIsotope(target: Element | string, choice: IsotopeChoice): void;
