export type MenuType = {
    id: string;
    slug: string;
    title: string;
    description?: string;
    img?: string;
    color: string;
    createdAt: string;
}[];

export type MenuTypeSimple = {
    title: string;
    description?: string;
    img?: string;
    slug: string;
}[];

export type ProductType = {
    id: string;
    title: string;
    desc: string;
    img?: string;
    price: number;
    isFeatured: boolean;
    isVisible: boolean;
    isSoldOut: boolean;
    catSlug: string;
    options?: { title: string; additionalPrice: number; img?: string }[];
};

export type OrderType = {
    id: string;
    userEmail?: string | null;
    price: number;
    products: CartItemType[];
    status: string;
    createdAt: Date;
    scheduledFor?: Date | string | null;
    intent_id?: string;
    source?: string;
    customerName?: string | null;
    amountPaid?: number | null;
    changeGiven?: number | null;
    paymentMethod?: string | null;
    notes?: string | null;
};

export type CashSessionSummary = {
    id: string;
    startTime: string;
    startingCash: number;
    totalSales: number;
    orders: number;
    expectedCash: number;
    cashCollected: number;
    changeGiven: number;
    notes: string | null;
};

export type CartItemType = {
    id: string;
    title: string;
    img?: string;
    price: number;
    subtotal: number;
    optionTitle?: string;
    quantity: number;
};

export type CartType = {
    products: CartItemType[];
    totalItems: number;
    totalPrice: number;
};

export type CommentType = {
    id: string;
    createdAt: Date;
    userEmail: string;
    title: string;
    comment: string;
    ratingWeb: number;
    ratingFood: number;
}

export type ActionTypes = {
    addToCart: (item: CartItemType) => void;
    removeFromCart: (item: CartItemType) => void;
    clearCart: () => void;
    plusOne: (item: CartItemType) => void;
    minusOne: (item: CartItemType) => void;
}