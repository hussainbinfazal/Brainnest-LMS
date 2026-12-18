import {
  failResponse,
  successResponse,
} from "@/lib/helpers/failResponseHelper";
import { NextRequest, NextResponse } from "next/server";
import {
  CartDocument,
  checkIp,
  CART_COURSE_IP_KEY,
  connectDB,
  logger,
  validateMongooseId,
} from "@repo/shared/server";
import {
  Course,
  Cart,
  ISessionUser,
  ICart,
  ICourse,
} from "@repo/shared/server";
import { Session } from "next-auth";
import { auth } from "@/auth";
import { CustomNextRequest } from "@/types/server";

export async function POST(
  request: CustomNextRequest,
  context: { params: Promise<{ courseId: string | string[] }> }
): Promise<NextResponse> {
  const { allowed, retryAfterSec, ip } = await checkIp(
    request,
    CART_COURSE_IP_KEY.namespace,
    CART_COURSE_IP_KEY.max,
    CART_COURSE_IP_KEY.windowSec
  );
  if (!allowed)
    return failResponse(
      { message: "Too many requests" },
      429,
      "Too many requests",
      { "Retry-After": String(retryAfterSec) },
      true
    );
  try {
    const authSession: Session | null = await auth();
    if (!authSession)
      return failResponse(
        { message: "Unauthorized", ip: ip },
        401,
        "Unauthorized",
        undefined,
        true
      );
    const sessionUser: ISessionUser | null = authSession?.user;

    if (!sessionUser)
      return failResponse(
        { message: "User not found" },
        403,
        "User not found",
        undefined,
        true
      );
    const params = await context.params;
    const courseId = Array.isArray(params.courseId)
      ? params.courseId[0]
      : params.courseId;
    if (
      validateMongooseId({ courseId: courseId }) ||
      validateMongooseId({ userId: sessionUser.id })
    )
      return failResponse(
        { message: "Course id and user id should be valid" },
        400,
        "Course id and user id should be valid",
        undefined,
        true
      );

    if (!courseId || !validateMongooseId({ courseId }))
      return failResponse(
        { message: "Course id is required" },
        400,
        "Course id is required",
        undefined,
        true
      );
    await connectDB(process.env.MONGODB_URI!);
    const [courseDB, cartDB] = await Promise.all([
      Course.findById(courseId).select("title price discount").lean(),
      Cart.findOne({ user: sessionUser.id }).lean(),
    ]);
    if (!courseDB)
      return failResponse(
        { message: "Course not found" },
        404,
        "Course not found",
        undefined,
        true
      );
    if (!cartDB)
      return failResponse(
        { message: "Cart not found" },
        404,
        "Cart not found",
        undefined,
        true
      );
    let cart: CartDocument | null = await Cart.findOne({
      user: sessionUser.id,
    });
    if (!cart) {
      const coursePrice: number = courseDB.price;
      const courseDiscount: number = courseDB.discount || 0;

      const subtotal: number = coursePrice;
      const discountAmount: number = parseFloat(
        ((courseDiscount / 100) * subtotal).toFixed(2)
      );
      const tax: number = parseFloat(
        ((subtotal - discountAmount) * 0.1).toFixed(2)
      );
      const total: number = parseFloat(
        (subtotal - discountAmount + tax).toFixed(2)
      );

      const newCart: CartDocument = new Cart({
        user: sessionUser.id,
        courses: [courseDB._id],
        subTotal: subtotal,
        discount: discountAmount,
        tax,
        total,
      });

      await newCart.save();

      await newCart.populate("courses", "instructor name");
    } else {
      const isCourseExist = cart.courses.find(
        (item) => item._id.toString() === courseDB._id.toString()
      );
      if (isCourseExist)
        return failResponse(
          { message: "Course already exists in cart" },
          400,
          "Course already exists in cart",
          undefined,
          true
        );

      cart.courses.push(courseDB._id);

      // Recalculate totals
      await cart.populate<{ courses: ICourse[] }>("courses");
      const populatedCourses: ICourse[] = cart.courses as ICourse[];

      const totalCoursePrice: number = populatedCourses.reduce(
        (sum, course) => sum + course.price,
        0
      );
      const totalDiscount: number = populatedCourses.reduce(
        (sum, course) => sum + (course.discount || 0),
        0
      );

      cart.subTotal = totalCoursePrice;
      const discountAmount = parseFloat(
        ((totalDiscount / 100) * cart.subTotal).toFixed(2)
      );
      cart.discount = discountAmount;
      cart.tax = parseFloat(
        ((cart.subTotal - discountAmount) * 0.1).toFixed(2)
      );
      cart.total = parseFloat(
        (cart.subTotal - discountAmount + cart.tax).toFixed(2)
      );

      await cart.save();
    }

    return successResponse(
      { message: "Course added to cart successfully", courseDB },
      200,
      "Course added to cart successfully",
      undefined,
      true
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    logger.error("Error in adding course to cart", { error: message });
    return failResponse(
      { message: `Error in adding course to cart` },
      500,
      `Error in adding course to cart`,
      undefined,
      true
    );
  }
}

export async function DELETE(
  request: CustomNextRequest,
  context: { params: Promise<{ courseId: string | string[] }> }
): Promise<NextResponse> {
  const { allowed, retryAfterSec, ip } = await checkIp(
    request,
    CART_COURSE_IP_KEY.namespace,
    CART_COURSE_IP_KEY.max,
    CART_COURSE_IP_KEY.windowSec
  );
  if (!allowed)
    return failResponse(
      { message: "Too many requests" },
      429,
      "Too many requests",
      { "Retry-After": String(retryAfterSec) },
      true
    );
  await connectDB();
  try {
    const authSession: Session | null = await auth();
    if (!authSession)
      return failResponse(
        { message: "Unauthorized", ip: ip },
        401,
        "Unauthorized",
        undefined,
        true
      );
    const user: ISessionUser | null = authSession?.user;
    const userId: string | null = user?.id || "";
    if (!user)
      return failResponse(
        { message: "User not found" },
        403,
        "User not found",
        undefined,
        true
      );
    const isUserIdValid = validateMongooseId({ userId });
    if (!isUserIdValid)
      return failResponse(
        { message: "User id should be valid" },
        400,
        "User id should be valid",
        undefined,
        true
      );
    const params = await context.params;
    const courseId = Array.isArray(params.courseId)
      ? params.courseId[0]
      : params.courseId;

    if (!courseId || !validateMongooseId({ courseId }))
      return failResponse(
        { message: "Course id is required" },
        400,
        "Course id is required",
        undefined,
        true
      );
    const course: ICourse | null = await Course.findById(courseId);
    if (!course)
      return failResponse(
        { message: "Course not found" },
        404,
        "Course not found",
        undefined,
        true
      );
    const cart: CartDocument | null = await Cart.findOne({ user: userId });
    if (!cart)
      return failResponse(
        { message: "Cart not found" },
        404,
        "Cart not found",
        undefined,
        true
      );
    const isCourseExist: boolean = cart.courses.some(
      (item) => item._id.toString() === course._id.toString()
    );
    if (!isCourseExist)
      return failResponse(
        { message: "Course not found in cart" },
        400,
        "Course not found in cart",
        undefined,
        true
      );
    cart.courses.filter(
      (item) => item._id.toString() !== course._id.toString()
    );
    // cart.courses.pull(course._id);
    await cart.save();
    logger.info("Course removed from cart successfully");
    return successResponse(
      { message: "Course removed from cart successfully", course },
      200,
      "Course removed from cart successfully",
      undefined,
      true
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    logger.error("Error in Deleting Course from cart", { error: message });
    return failResponse(
      { message: `Error in Deleting Course` },
      500,
      `Error in Deleting Course`,
      undefined,
      true
    );
  }
}
