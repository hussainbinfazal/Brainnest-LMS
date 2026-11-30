import { USER_ROLE } from "@repo/shared";
import { SocketUser } from "../../socket";
import { Enrollment } from "@repo/shared/server";
import mongoose from "mongoose";

export async function canAccessCourse(user: SocketUser, courseId: string): Promise<boolean> {
    // admins can see every room
    if (user.role === USER_ROLE.ADMIN) return true;
    // ASSUMPTION: collection "usercourses" has { userId, courseId } for enrollments
    // ADJUST the collection and field names to match your real enrollment model
    const enrollment = await Enrollment
        .findOne(
            // match this user and this course, cast both to ObjectId
            {
                userId: new mongoose.Types.ObjectId(user.id),
                courseId: new mongoose.Types.ObjectId(courseId),
            },
            // we only need to know it exists, so fetch just _id
            { projection: { _id: 1 } }
        );
    // true when an enrollment document exists
    return Boolean(enrollment);
}