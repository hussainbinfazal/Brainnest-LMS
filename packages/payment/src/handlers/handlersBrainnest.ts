import { EnrollmentStatus } from '@repo/shared/models/Course/Enums';
import { Chat, CreditPack, Enrollment, Order, userCourse, Wallet, WalletTransaction } from '@repo/shared/server';
import type { OrderDocument } from '@repo/shared/server';

import { ORDER_STATUS, PAYMENT_STATUS } from '../payment.constant';
import type { PaymentHandlers } from '../payment.types';

export const brainnestHandlers: PaymentHandlers = {
    ///Payment on Model
    ///Post Payment Settlement
    Course: {
        fulfill: async ({ payment, session }) => {
            const orderToFulfill: OrderDocument | null = await Order.findOne({
                user: payment.paymentBy,
                razorpayOrderId: payment.razorpayOrderId,
                status: {
                    $in: [ORDER_STATUS.PENDING, ORDER_STATUS.FAILED],
                },
            }).session(session);
            if (!orderToFulfill)
                throw new Error(
                    `Order for payment ${payment.razorpayOrderId} is not payable`,
                );

            const expectedAmountInPaise = Math.round(payment.amount * 100);
            const orderItem = orderToFulfill.orderItems.find(
                (item) => String(item.item) === String(payment.paymentOf),
            );
            const orderItemsAmountInPaise = orderToFulfill.orderItems.reduce(
                (total, item) => total + Math.round(item.price * 100),
                0,
            );
            if (
                !orderItem ||
                orderToFulfill.orderItems.length !== 1 ||
                Math.round(orderToFulfill.totalPrice * 100) !== expectedAmountInPaise ||
                Math.round(orderItem.price * 100) !== expectedAmountInPaise ||
                orderItemsAmountInPaise !== expectedAmountInPaise
            ) {
                throw new Error(
                    `Order details do not match payment ${payment.razorpayOrderId}`,
                );
            }

            // Update Order status and payment details only after the order/payment match.
            const order: OrderDocument | null = await Order.findOneAndUpdate(
                {
                    _id: orderToFulfill._id,
                    user: payment.paymentBy,
                    razorpayOrderId: payment.razorpayOrderId,
                    status: { $in: [ORDER_STATUS.PENDING, ORDER_STATUS.FAILED] },
                },
                {
                    $set: {
                        status: ORDER_STATUS.COMPLETED,
                        isPaid: true,
                        paymentMethod: payment.paymentMethod,
                        razorpayOrderId: payment.razorpayOrderId,
                        paymentResult: {
                            id: payment.paymentId,
                            status: PAYMENT_STATUS.COMPLETED,
                            update_time: new Date().toISOString(),
                        },
                        paidAt: new Date(),
                        totalPrice: payment.amount,
                    },
                },
                { returnDocument: 'after', session },
            );
            if (!order)
                throw new Error(
                    `Order for payment ${payment.razorpayOrderId} is not payable`,
                );
            const courseIds = order.orderItems
                .filter((item) => item.itemType === 'course')
                .map((item) => item.item);

            await Enrollment.bulkWrite(
                courseIds.map((courseId) => ({
                    updateOne: {
                        filter: { userId: order.user },
                        update: {
                            $set: {
                                courseId: courseId,
                                userId: payment.paymentBy,
                                paymentId: payment._id,
                                status: EnrollmentStatus.Completed,
                                enrolledAt: new Date(),
                            },
                        },
                        upsert: true,
                    },
                })),
                { session },
            );

            /// Create user and link to course
            await userCourse.bulkWrite(
                courseIds.map((courseId) => ({
                    updateOne: {
                        filter: { userId: payment.paymentBy, courseId: courseId },
                        update: {
                            $set: {
                                userId: payment.paymentBy,
                                enrolledAt: new Date(),
                                isEnrolled: true,
                            },
                        },
                        upsert: true,
                    },
                })),
                { session },
            );
        },
        // Called by the sweep when a payment is abandoned
        expire: async ({ payment, session }) => {
            await Order.updateOne(
                {
                    user: payment.paymentBy,
                    razorpayOrderId: payment.razorpayOrderId,
                    status: ORDER_STATUS.PENDING,
                },
                {
                    $set: {
                        status: ORDER_STATUS.FAILED,
                        paymentResult: {
                            id: payment.paymentId,
                            status: PAYMENT_STATUS.FAILED,
                            update_time: new Date().toISOString(),
                        },
                    },
                },
                { session },
            );
        },
    },
    // paymentOnModel === "CreditPack"
    CreditPack: {
        // Runs inside the settle transaction
        fulfill: async ({ payment, session }) => {
            // Idempotent set, so no status filter that could wrongly return null on replay
            const orderToFulfill: OrderDocument | null = await Order.findOne({
                user: payment.paymentBy,
                razorpayOrderId: payment.razorpayOrderId,
                status: {
                    $in: [ORDER_STATUS.PENDING, ORDER_STATUS.FAILED],
                },
            }).session(session);
            if (!orderToFulfill)
                throw new Error(
                    `Order for payment ${payment.razorpayOrderId} is not payable`,
                );

            const expectedAmountInPaise = Math.round(payment.amount * 100);
            const orderItem = orderToFulfill.orderItems.find(
                (item) => String(item.item) === String(payment.paymentOf),
            );
            const orderItemsAmountInPaise = orderToFulfill.orderItems.reduce(
                (total, item) => total + Math.round(item.price * 100),
                0,
            );
            if (
                !orderItem ||
                orderToFulfill.orderItems.length !== 1 ||
                Math.round(orderToFulfill.totalPrice * 100) !== expectedAmountInPaise ||
                Math.round(orderItem.price * 100) !== expectedAmountInPaise ||
                orderItemsAmountInPaise !== expectedAmountInPaise
            ) {
                throw new Error(
                    `Order details do not match payment ${payment.razorpayOrderId}`,
                );
            }

            // Update Order status and payment details only after the order/payment match.
            const order: OrderDocument | null = await Order.findOneAndUpdate(
                {
                    _id: orderToFulfill._id,
                    user: payment.paymentBy,
                    razorpayOrderId: payment.razorpayOrderId,
                    status: { $in: [ORDER_STATUS.PENDING, ORDER_STATUS.FAILED] },
                },
                {
                    $set: {
                        status: ORDER_STATUS.COMPLETED,
                        isPaid: true,
                        paymentMethod: payment.paymentMethod,
                        razorpayOrderId: payment.razorpayOrderId,
                        paymentResult: {
                            id: payment.paymentId,
                            status: PAYMENT_STATUS.COMPLETED,
                            update_time: new Date().toISOString(),
                        },
                        paidAt: new Date(),
                        totalPrice: payment.amount,
                    },
                },
                { returnDocument: 'after', session },
            );
            if (!order)
                throw new Error(
                    `Order for payment ${payment.razorpayOrderId} is not payable`,
                );

            // Handle credit pack items
            const creditPackItems = order.orderItems.filter(
                (item) => item.itemType === 'creditPack'
            );

            for (const item of creditPackItems) {
                const creditPack = await CreditPack.findById(item.item)
                    .session(session)
                    .lean()
                    .exec();
                if (!creditPack)
                    throw new Error(`Credit pack ${item.item} not found`);

                const creditsToAdd = creditPack.credits;
                const wallet = await Wallet.findOneAndUpdate(
                    { userId: payment.paymentBy },
                    { $inc: { credits: creditsToAdd } },
                    { returnDocument: "after", session, upsert: true },
                );
                if (!wallet)
                    throw new Error(
                        `Wallet for user ${payment.paymentBy} not found`,
                    );

                const creditsBefore = wallet.credits - creditsToAdd;
                const balanceChange = creditsBefore === 0
                    ? 0
                    : Number(((creditsToAdd / creditsBefore) * 100).toFixed(2));
                await Wallet.updateOne(
                    { _id: wallet._id },
                    { $set: { balanceChange } },
                    { session },
                );

                // Record wallet transaction
                await WalletTransaction.create([{
                    userId: payment.paymentBy,
                    type: 'purchase',
                    amount: creditsToAdd,
                    refId: item.item,
                    paymentId: payment.paymentId,
                    refType: 'credit_pack_purchase',
                    balanceBefore: creditsBefore,
                    balanceAfter: wallet.credits,
                    description: `Credit pack purchase: ${creditsToAdd} credits`,
                }], { session });
            }
        },
        // Called by the sweep when a payment is abandoned
        expire: async ({ payment, session }) => {
            await Order.updateOne(
                {
                    user: payment.paymentBy,
                    razorpayOrderId: payment.razorpayOrderId,
                    status: ORDER_STATUS.PENDING,
                },
                {
                    $set: {
                        status: ORDER_STATUS.FAILED,
                        paymentResult: {
                            id: payment.paymentId,
                            status: PAYMENT_STATUS.FAILED,
                            update_time: new Date().toISOString(),
                        },
                    },
                },
                { session },
            );
        },
    },

    Chat: {
        // Runs inside the settle transaction
        fulfill: async ({ payment, session }) => {
            // Idempotent set, so no status filter that could wrongly return null on replay
            const chat = await Chat.findOneAndUpdate(
                { _id: payment.paymentOf },
                { $set: { isActive: true } },
                { returnDocument: 'after', session },
            );
            // Throw so the transaction aborts if the chat is missing
            if (!chat) throw new Error(`Chat ${payment.paymentOf} not found`);
        },
    },
};
