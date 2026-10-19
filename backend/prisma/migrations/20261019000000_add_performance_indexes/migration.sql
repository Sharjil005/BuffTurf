-- CreateIndex
CREATE INDEX `bookings_user_id_status_idx` ON `bookings`(`user_id`, `status`);
-- CreateIndex
CREATE INDEX `bookings_turf_id_booking_date_idx` ON `bookings`(`turf_id`, `booking_date`);
-- CreateIndex
CREATE INDEX `bookings_turf_id_status_idx` ON `bookings`(`turf_id`, `status`);
-- CreateIndex
CREATE INDEX `time_slots_turf_id_day_of_week_is_active_idx` ON `time_slots`(`turf_id`, `day_of_week`, `is_active`);
-- CreateIndex
CREATE INDEX `payments_status_created_at_idx` ON `payments`(`status`, `created_at`);
-- CreateIndex
CREATE INDEX `reviews_turf_id_rating_idx` ON `reviews`(`turf_id`, `rating`);
-- CreateIndex
CREATE INDEX `notifications_user_id_is_read_idx` ON `notifications`(`user_id`, `is_read`);
-- CreateIndex
CREATE INDEX `complaints_turf_id_idx` ON `complaints`(`turf_id`);
-- CreateIndex
CREATE INDEX `complaints_status_created_at_idx` ON `complaints`(`status`, `created_at`);

-- DropIndex (after the composite indexes exist so FK columns stay indexed)
DROP INDEX `bookings_user_id_idx` ON `bookings`;
-- DropIndex
DROP INDEX `bookings_turf_id_idx` ON `bookings`;
-- DropIndex
DROP INDEX `time_slots_turf_id_idx` ON `time_slots`;
-- DropIndex
DROP INDEX `reviews_turf_id_idx` ON `reviews`;
-- DropIndex
DROP INDEX `notifications_user_id_idx` ON `notifications`;
