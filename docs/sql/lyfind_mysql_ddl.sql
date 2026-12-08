-- LyFind CSA Lost & Found Management System
-- MySQL 8.4 InnoDB DDL generated from lyfind/schema.sql via lyfind/mysql_schema.py

CREATE TABLE IF NOT EXISTS `lyfind_users` (
`id` BIGINT NOT NULL AUTO_INCREMENT,
`email` VARCHAR(255) COLLATE utf8mb4_unicode_ci NOT NULL,
`role` VARCHAR(255) NOT NULL,
`password_hash` LONGTEXT,
`active` BIGINT NOT NULL DEFAULT (1),
`blocked` BIGINT NOT NULL DEFAULT (0),
`email_verified` BIGINT NOT NULL DEFAULT (1),
`student_number` LONGTEXT NOT NULL DEFAULT (''),
`phone` LONGTEXT NOT NULL DEFAULT (''),
`first_name` LONGTEXT NOT NULL DEFAULT (''),
`middle_name` LONGTEXT NOT NULL DEFAULT (''),
`last_name` LONGTEXT NOT NULL DEFAULT (''),
`suffix` LONGTEXT NOT NULL DEFAULT (''),
`created_at` LONGTEXT NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(),'%Y-%m-%dT%H:%i:%SZ')),
`name` VARCHAR(512) GENERATED ALWAYS AS (TRIM(CONCAT(TRIM(first_name),' ',IF(TRIM(middle_name)!='',CONCAT(TRIM(middle_name),' '),''),TRIM(last_name),IF(TRIM(suffix)!='',CONCAT(' ',TRIM(suffix)),'')))) VIRTUAL,
PRIMARY KEY (`id`),
CONSTRAINT `lyfind_users_check_0` CHECK (role IN ('student','professor','guest','staff','admin')),
CONSTRAINT `lyfind_users_check_1` CHECK (active IN (0,1)),
CONSTRAINT `lyfind_users_check_2` CHECK (blocked IN (0,1)),
CONSTRAINT `lyfind_users_check_3` CHECK (email_verified IN (0,1)),
UNIQUE KEY `index_0` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_feedback` (
`id` BIGINT NOT NULL AUTO_INCREMENT,
`user_id` BIGINT NOT NULL,
`message` LONGTEXT NOT NULL,
`created_at` VARCHAR(255) NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(),'%Y-%m-%dT%H:%i:%SZ')),
PRIMARY KEY (`id`),
CONSTRAINT `lyfind_feedback_check_0` CHECK (CHAR_LENGTH(message) BETWEEN 1 AND 2000),
KEY `index_0` (`user_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_uploads` (
`id` BIGINT NOT NULL AUTO_INCREMENT,
`owner_id` BIGINT NOT NULL,
`claim_id` BIGINT,
`kind` LONGTEXT NOT NULL,
`path` LONGTEXT NOT NULL,
`mime` LONGTEXT NOT NULL,
`original_name` LONGTEXT NOT NULL,
`created_at` LONGTEXT NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(),'%Y-%m-%dT%H:%i:%SZ')),
PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_lost_reports` (
`id` BIGINT NOT NULL AUTO_INCREMENT,
`owner_id` BIGINT NOT NULL,
`category` LONGTEXT NOT NULL,
`description` LONGTEXT NOT NULL,
`color` LONGTEXT NOT NULL DEFAULT (''),
`brand` LONGTEXT NOT NULL DEFAULT (''),
`place` LONGTEXT NOT NULL,
`date_lost` LONGTEXT NOT NULL,
`identifying_marks` LONGTEXT NOT NULL DEFAULT (''),
`photo_id` BIGINT,
`time_lost` LONGTEXT NOT NULL DEFAULT (''),
`status` VARCHAR(255) NOT NULL DEFAULT ('open'),
`flagged` BIGINT NOT NULL DEFAULT (0),
`hidden` BIGINT NOT NULL DEFAULT (0),
`created_at` LONGTEXT NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(),'%Y-%m-%dT%H:%i:%SZ')),
PRIMARY KEY (`id`),
CONSTRAINT `lyfind_lost_reports_check_0` CHECK (status IN ('open','closed')),
CONSTRAINT `lyfind_lost_reports_check_1` CHECK (flagged IN (0,1)),
CONSTRAINT `lyfind_lost_reports_check_2` CHECK (hidden IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_found_reports` (
`id` BIGINT NOT NULL AUTO_INCREMENT,
`finder_id` BIGINT NOT NULL,
`category` LONGTEXT NOT NULL,
`description` LONGTEXT NOT NULL,
`place` LONGTEXT NOT NULL,
`date_found` LONGTEXT NOT NULL,
`turn_in_deadline` LONGTEXT NOT NULL,
`color` LONGTEXT NOT NULL DEFAULT (''),
`brand` LONGTEXT NOT NULL DEFAULT (''),
`time_found` LONGTEXT NOT NULL DEFAULT (''),
`where_now` LONGTEXT NOT NULL DEFAULT ('with_me'),
`photo_id` BIGINT,
`status` VARCHAR(255) NOT NULL DEFAULT ('awaiting_turn_in'),
`hidden` BIGINT NOT NULL DEFAULT (0),
`created_at` LONGTEXT NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(),'%Y-%m-%dT%H:%i:%SZ')),
PRIMARY KEY (`id`),
CONSTRAINT `lyfind_found_reports_check_0` CHECK (status IN ('awaiting_turn_in','received')),
CONSTRAINT `lyfind_found_reports_check_1` CHECK (hidden IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_items` (
`id` BIGINT NOT NULL AUTO_INCREMENT,
`found_report_id` BIGINT,
`recorded_by` BIGINT NOT NULL,
`category` LONGTEXT NOT NULL,
`description` LONGTEXT NOT NULL,
`color` LONGTEXT NOT NULL DEFAULT (''),
`brand` LONGTEXT NOT NULL DEFAULT (''),
`place` LONGTEXT NOT NULL,
`date_found` LONGTEXT NOT NULL,
`private_details` LONGTEXT NOT NULL,
`photo_id` BIGINT,
`status` VARCHAR(255) NOT NULL DEFAULT ('available'),
`received_at` LONGTEXT NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(),'%Y-%m-%dT%H:%i:%SZ')),
`unclaimed_after_days` BIGINT NOT NULL DEFAULT (30),
PRIMARY KEY (`id`),
CONSTRAINT `lyfind_items_check_0` CHECK (status IN ('available','under_verification','released','unclaimed')),
CONSTRAINT `lyfind_items_check_1` CHECK (unclaimed_after_days > 0),
UNIQUE KEY `index_0` (`found_report_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_matches` (
`id` BIGINT NOT NULL AUTO_INCREMENT,
`report_id` BIGINT NOT NULL,
`item_id` BIGINT NOT NULL,
`score` DOUBLE NOT NULL,
`level` VARCHAR(255) NOT NULL,
`method` VARCHAR(255) NOT NULL,
`score_details` LONGTEXT NOT NULL DEFAULT ('{}'),
`status` VARCHAR(255) NOT NULL DEFAULT ('suggested'),
`decided_by` BIGINT,
`created_at` LONGTEXT NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(),'%Y-%m-%dT%H:%i:%SZ')),
PRIMARY KEY (`id`),
CONSTRAINT `lyfind_matches_check_0` CHECK (score BETWEEN 0 AND 100),
CONSTRAINT `lyfind_matches_check_1` CHECK (level IN ('strong','possible')),
CONSTRAINT `lyfind_matches_check_2` CHECK (status IN ('suggested','confirmed','dismissed')),
UNIQUE KEY `index_0` (`report_id`,`item_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_item_photos` (
`item_id` BIGINT NOT NULL,
`upload_id` BIGINT NOT NULL,
`position` BIGINT NOT NULL,
PRIMARY KEY (`item_id`,`position`),
CONSTRAINT `lyfind_item_photos_check_0` CHECK (position BETWEEN 1 AND 3),
UNIQUE KEY `index_1` (`upload_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_matching_runs` (
`id` BIGINT NOT NULL AUTO_INCREMENT,
`actor_id` BIGINT NOT NULL,
`configuration` LONGTEXT NOT NULL,
`created_at` LONGTEXT NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(),'%Y-%m-%dT%H:%i:%SZ')),
PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_matching_run_results` (
`run_id` BIGINT NOT NULL,
`report_id` BIGINT NOT NULL,
`item_id` BIGINT NOT NULL,
`score` DOUBLE NOT NULL,
`level` VARCHAR(255) NOT NULL,
`method` VARCHAR(255) NOT NULL,
PRIMARY KEY (`run_id`,`report_id`,`item_id`),
CONSTRAINT `lyfind_matching_run_results_check_0` CHECK (score BETWEEN 0 AND 100),
CONSTRAINT `lyfind_matching_run_results_check_1` CHECK (level IN ('strong','possible','lower'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_match_feedback` (
`report_id` BIGINT NOT NULL,
`item_id` BIGINT NOT NULL,
`reviewer_id` BIGINT NOT NULL,
`judgment` VARCHAR(255) NOT NULL,
`score` DOUBLE NOT NULL,
`scoring_version` BIGINT,
`method` VARCHAR(255) NOT NULL,
`model` LONGTEXT NOT NULL,
`created_at` LONGTEXT NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(),'%Y-%m-%dT%H:%i:%SZ')),
PRIMARY KEY (`report_id`,`item_id`,`reviewer_id`),
CONSTRAINT `lyfind_match_feedback_check_0` CHECK (judgment IN ('same','different','uncertain')),
CONSTRAINT `lyfind_match_feedback_check_1` CHECK (score BETWEEN 0 AND 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_claims` (
`id` BIGINT NOT NULL AUTO_INCREMENT,
`claimant_id` BIGINT NOT NULL,
`item_id` BIGINT NOT NULL,
`report_id` BIGINT NOT NULL,
`online_consent` BIGINT NOT NULL,
`status` VARCHAR(255) NOT NULL DEFAULT ('step1_pending'),
`online_verified_by` BIGINT,
`in_person_verified_by` BIGINT,
`in_person_consent` BIGINT NOT NULL DEFAULT (0),
`consent_at` LONGTEXT,
`consent_purpose` LONGTEXT,
`consent_recorded_by` BIGINT,
`claimant_photo` BIGINT,
`id_photo` BIGINT,
`signature` BIGINT,
`evidence_captured_at` LONGTEXT,
`approved_by` BIGINT,
`approved_at` LONGTEXT,
`released_by` BIGINT,
`released_at` LONGTEXT,
`handover_note` LONGTEXT NOT NULL DEFAULT (''),
`reason` LONGTEXT NOT NULL DEFAULT (''),
`flagged` BIGINT NOT NULL DEFAULT (0),
`created_at` LONGTEXT NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(),'%Y-%m-%dT%H:%i:%SZ')),
PRIMARY KEY (`id`),
CONSTRAINT `lyfind_claims_check_0` CHECK (online_consent IN (0,1)),
CONSTRAINT `lyfind_claims_check_1` CHECK (status IN ('step1_pending','information_required','step2_pending','verified','approved','rejected','canceled','released')),
CONSTRAINT `lyfind_claims_check_2` CHECK (in_person_consent IN (0,1)),
CONSTRAINT `lyfind_claims_check_3` CHECK (flagged IN (0,1)),
KEY `index_0` (`claimant_id`,`item_id`,`status`),
`active_item` BIGINT GENERATED ALWAYS AS (IF(status IN ('step1_pending','information_required','step2_pending','verified','approved'),item_id,NULL)) VIRTUAL,
UNIQUE KEY `active_item` (`active_item`),
`released_item` BIGINT GENERATED ALWAYS AS (IF(status='released',item_id,NULL)) VIRTUAL,
UNIQUE KEY `released_item` (`released_item`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_claim_answers` (
`claim_id` BIGINT NOT NULL,
`question` VARCHAR(255) NOT NULL,
`answer` LONGTEXT NOT NULL,
PRIMARY KEY (`claim_id`,`question`),
CONSTRAINT `lyfind_claim_answers_check_0` CHECK (CHAR_LENGTH(trim(question)) > 0),
CONSTRAINT `lyfind_claim_answers_check_1` CHECK (CHAR_LENGTH(trim(answer)) BETWEEN 1 AND 3000)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_claim_information` (
`id` BIGINT NOT NULL AUTO_INCREMENT,
`claim_id` BIGINT NOT NULL,
`requested_by` BIGINT NOT NULL,
`prompt` LONGTEXT NOT NULL,
`requested_at` LONGTEXT NOT NULL,
`response` LONGTEXT,
`responded_at` LONGTEXT,
PRIMARY KEY (`id`),
CONSTRAINT `lyfind_claim_information_check_0` CHECK ((response IS NULL) = (responded_at IS NULL)),
`open_claim` BIGINT GENERATED ALWAYS AS (IF(response IS NULL,claim_id,NULL)) VIRTUAL,
UNIQUE KEY `open_claim` (`open_claim`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_lost_report_photos` (
`report_id` BIGINT NOT NULL,
`upload_id` BIGINT NOT NULL,
`position` BIGINT NOT NULL,
PRIMARY KEY (`report_id`,`position`),
CONSTRAINT `lyfind_lost_report_photos_check_0` CHECK (position BETWEEN 1 AND 3),
UNIQUE KEY `index_1` (`upload_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_notifications` (
`id` BIGINT NOT NULL AUTO_INCREMENT,
`user_id` BIGINT NOT NULL,
`message` LONGTEXT NOT NULL,
`report_id` BIGINT,
`claim_id` BIGINT,
`created_at` LONGTEXT NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(),'%Y-%m-%dT%H:%i:%SZ')),
PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_audit_logs` (
`id` BIGINT NOT NULL AUTO_INCREMENT,
`actor_id` BIGINT,
`action` LONGTEXT NOT NULL,
`detail` LONGTEXT NOT NULL,
`created_at` LONGTEXT NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(),'%Y-%m-%dT%H:%i:%SZ')),
PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_sessions` (
`token_hash` VARCHAR(255) NOT NULL,
`user_id` BIGINT,
`csrf` LONGTEXT NOT NULL,
`expires` DOUBLE NOT NULL,
`oauth_flow` LONGTEXT,
PRIMARY KEY (`token_hash`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_login_limits` (
`identity` VARCHAR(255) NOT NULL,
`failures` BIGINT NOT NULL DEFAULT (0),
`locked_until` DOUBLE NOT NULL DEFAULT (0),
PRIMARY KEY (`identity`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_email_codes` (
`id` BIGINT NOT NULL AUTO_INCREMENT,
`email` VARCHAR(255) COLLATE utf8mb4_unicode_ci NOT NULL,
`purpose` VARCHAR(255) NOT NULL,
`salt` LONGTEXT NOT NULL,
`code_hash` LONGTEXT NOT NULL,
`expires` DOUBLE NOT NULL,
`attempts` BIGINT NOT NULL DEFAULT (0),
`used` BIGINT NOT NULL DEFAULT (0),
`requested` DOUBLE NOT NULL,
PRIMARY KEY (`id`),
CONSTRAINT `lyfind_email_codes_check_0` CHECK (purpose IN ('school','signup')),
KEY `index_0` (`email`,`purpose`,`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_desk_holds` (
`id` BIGINT NOT NULL AUTO_INCREMENT,
`staff_id` BIGINT NOT NULL,
`guest_email` VARCHAR(255) COLLATE utf8mb4_unicode_ci NOT NULL,
`category` LONGTEXT NOT NULL,
`description` LONGTEXT NOT NULL,
`color` LONGTEXT NOT NULL DEFAULT (''),
`brand` LONGTEXT NOT NULL DEFAULT (''),
`place` LONGTEXT NOT NULL,
`date_lost` LONGTEXT NOT NULL,
`identifying_marks` LONGTEXT NOT NULL DEFAULT (''),
`photo_id` BIGINT,
`time_lost` LONGTEXT NOT NULL DEFAULT (''),
`status` VARCHAR(255) NOT NULL DEFAULT ('waiting'),
`report_id` BIGINT,
`created_at` LONGTEXT NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(),'%Y-%m-%dT%H:%i:%SZ')),
PRIMARY KEY (`id`),
CONSTRAINT `lyfind_desk_holds_check_0` CHECK (status IN ('waiting','saved','dropped')),
KEY `index_0` (`guest_email`,`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_rate_events` (
`id` BIGINT NOT NULL AUTO_INCREMENT,
`bucket` VARCHAR(255) NOT NULL,
`at` DOUBLE NOT NULL,
PRIMARY KEY (`id`),
KEY `index_0` (`bucket`,`at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_roster` (
`id` BIGINT NOT NULL AUTO_INCREMENT,
`email` VARCHAR(255) COLLATE utf8mb4_unicode_ci NOT NULL,
`name` LONGTEXT NOT NULL DEFAULT (''),
`student_number` LONGTEXT NOT NULL DEFAULT (''),
`role` VARCHAR(255) NOT NULL DEFAULT ('student'),
`active` BIGINT NOT NULL DEFAULT (1),
`created_at` LONGTEXT NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(),'%Y-%m-%dT%H:%i:%SZ')),
PRIMARY KEY (`id`),
CONSTRAINT `lyfind_roster_check_0` CHECK (role IN ('student','professor')),
CONSTRAINT `lyfind_roster_check_1` CHECK (active IN (0,1)),
UNIQUE KEY `index_0` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_submission_receipts` (
`user_id` BIGINT NOT NULL,
`operation` VARCHAR(255) NOT NULL,
`submission_id` VARCHAR(255) NOT NULL,
`payload_hash` LONGTEXT NOT NULL,
`receipt` LONGTEXT NOT NULL,
`created_at` LONGTEXT NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(),'%Y-%m-%dT%H:%i:%SZ')),
PRIMARY KEY (`user_id`,`operation`,`submission_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `lyfind_ai_match_cache` (
`cache_key` VARCHAR(255) NOT NULL,
`method` VARCHAR(255) NOT NULL,
`details` LONGTEXT NOT NULL,
PRIMARY KEY (`cache_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Foreign Key Constraints
ALTER TABLE `lyfind_feedback` ADD CONSTRAINT `lyfind_feedback_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_uploads` ADD CONSTRAINT `lyfind_uploads_claim_id_fk` FOREIGN KEY (`claim_id`) REFERENCES `lyfind_claims` (`id`);
ALTER TABLE `lyfind_uploads` ADD CONSTRAINT `lyfind_uploads_owner_id_fk` FOREIGN KEY (`owner_id`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_lost_reports` ADD CONSTRAINT `lyfind_lost_reports_photo_id_fk` FOREIGN KEY (`photo_id`) REFERENCES `lyfind_uploads` (`id`);
ALTER TABLE `lyfind_lost_reports` ADD CONSTRAINT `lyfind_lost_reports_owner_id_fk` FOREIGN KEY (`owner_id`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_found_reports` ADD CONSTRAINT `lyfind_found_reports_photo_id_fk` FOREIGN KEY (`photo_id`) REFERENCES `lyfind_uploads` (`id`);
ALTER TABLE `lyfind_found_reports` ADD CONSTRAINT `lyfind_found_reports_finder_id_fk` FOREIGN KEY (`finder_id`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_items` ADD CONSTRAINT `lyfind_items_photo_id_fk` FOREIGN KEY (`photo_id`) REFERENCES `lyfind_uploads` (`id`);
ALTER TABLE `lyfind_items` ADD CONSTRAINT `lyfind_items_recorded_by_fk` FOREIGN KEY (`recorded_by`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_items` ADD CONSTRAINT `lyfind_items_found_report_id_fk` FOREIGN KEY (`found_report_id`) REFERENCES `lyfind_found_reports` (`id`);
ALTER TABLE `lyfind_matches` ADD CONSTRAINT `lyfind_matches_decided_by_fk` FOREIGN KEY (`decided_by`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_matches` ADD CONSTRAINT `lyfind_matches_item_id_fk` FOREIGN KEY (`item_id`) REFERENCES `lyfind_items` (`id`);
ALTER TABLE `lyfind_matches` ADD CONSTRAINT `lyfind_matches_report_id_fk` FOREIGN KEY (`report_id`) REFERENCES `lyfind_lost_reports` (`id`);
ALTER TABLE `lyfind_item_photos` ADD CONSTRAINT `lyfind_item_photos_upload_id_fk` FOREIGN KEY (`upload_id`) REFERENCES `lyfind_uploads` (`id`);
ALTER TABLE `lyfind_item_photos` ADD CONSTRAINT `lyfind_item_photos_item_id_fk` FOREIGN KEY (`item_id`) REFERENCES `lyfind_items` (`id`);
ALTER TABLE `lyfind_matching_runs` ADD CONSTRAINT `lyfind_matching_runs_actor_id_fk` FOREIGN KEY (`actor_id`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_matching_run_results` ADD CONSTRAINT `lyfind_matching_run_results_item_id_fk` FOREIGN KEY (`item_id`) REFERENCES `lyfind_items` (`id`);
ALTER TABLE `lyfind_matching_run_results` ADD CONSTRAINT `lyfind_matching_run_results_report_id_fk` FOREIGN KEY (`report_id`) REFERENCES `lyfind_lost_reports` (`id`);
ALTER TABLE `lyfind_matching_run_results` ADD CONSTRAINT `lyfind_matching_run_results_run_id_fk` FOREIGN KEY (`run_id`) REFERENCES `lyfind_matching_runs` (`id`);
ALTER TABLE `lyfind_match_feedback` ADD CONSTRAINT `lyfind_match_feedback_reviewer_id_fk` FOREIGN KEY (`reviewer_id`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_match_feedback` ADD CONSTRAINT `lyfind_match_feedback_item_id_fk` FOREIGN KEY (`item_id`) REFERENCES `lyfind_items` (`id`);
ALTER TABLE `lyfind_match_feedback` ADD CONSTRAINT `lyfind_match_feedback_report_id_fk` FOREIGN KEY (`report_id`) REFERENCES `lyfind_lost_reports` (`id`);
ALTER TABLE `lyfind_claims` ADD CONSTRAINT `lyfind_claims_released_by_fk` FOREIGN KEY (`released_by`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_claims` ADD CONSTRAINT `lyfind_claims_approved_by_fk` FOREIGN KEY (`approved_by`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_claims` ADD CONSTRAINT `lyfind_claims_signature_fk` FOREIGN KEY (`signature`) REFERENCES `lyfind_uploads` (`id`);
ALTER TABLE `lyfind_claims` ADD CONSTRAINT `lyfind_claims_id_photo_fk` FOREIGN KEY (`id_photo`) REFERENCES `lyfind_uploads` (`id`);
ALTER TABLE `lyfind_claims` ADD CONSTRAINT `lyfind_claims_claimant_photo_fk` FOREIGN KEY (`claimant_photo`) REFERENCES `lyfind_uploads` (`id`);
ALTER TABLE `lyfind_claims` ADD CONSTRAINT `lyfind_claims_consent_recorded_by_fk` FOREIGN KEY (`consent_recorded_by`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_claims` ADD CONSTRAINT `lyfind_claims_in_person_verified_by_fk` FOREIGN KEY (`in_person_verified_by`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_claims` ADD CONSTRAINT `lyfind_claims_online_verified_by_fk` FOREIGN KEY (`online_verified_by`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_claims` ADD CONSTRAINT `lyfind_claims_report_id_fk` FOREIGN KEY (`report_id`) REFERENCES `lyfind_lost_reports` (`id`);
ALTER TABLE `lyfind_claims` ADD CONSTRAINT `lyfind_claims_item_id_fk` FOREIGN KEY (`item_id`) REFERENCES `lyfind_items` (`id`);
ALTER TABLE `lyfind_claims` ADD CONSTRAINT `lyfind_claims_claimant_id_fk` FOREIGN KEY (`claimant_id`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_claim_answers` ADD CONSTRAINT `lyfind_claim_answers_claim_id_fk` FOREIGN KEY (`claim_id`) REFERENCES `lyfind_claims` (`id`) ON DELETE CASCADE;
ALTER TABLE `lyfind_claim_information` ADD CONSTRAINT `lyfind_claim_information_requested_by_fk` FOREIGN KEY (`requested_by`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_claim_information` ADD CONSTRAINT `lyfind_claim_information_claim_id_fk` FOREIGN KEY (`claim_id`) REFERENCES `lyfind_claims` (`id`);
ALTER TABLE `lyfind_lost_report_photos` ADD CONSTRAINT `lyfind_lost_report_photos_upload_id_fk` FOREIGN KEY (`upload_id`) REFERENCES `lyfind_uploads` (`id`);
ALTER TABLE `lyfind_lost_report_photos` ADD CONSTRAINT `lyfind_lost_report_photos_report_id_fk` FOREIGN KEY (`report_id`) REFERENCES `lyfind_lost_reports` (`id`);
ALTER TABLE `lyfind_notifications` ADD CONSTRAINT `lyfind_notifications_claim_id_fk` FOREIGN KEY (`claim_id`) REFERENCES `lyfind_claims` (`id`);
ALTER TABLE `lyfind_notifications` ADD CONSTRAINT `lyfind_notifications_report_id_fk` FOREIGN KEY (`report_id`) REFERENCES `lyfind_lost_reports` (`id`);
ALTER TABLE `lyfind_notifications` ADD CONSTRAINT `lyfind_notifications_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_audit_logs` ADD CONSTRAINT `lyfind_audit_logs_actor_id_fk` FOREIGN KEY (`actor_id`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_sessions` ADD CONSTRAINT `lyfind_sessions_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_desk_holds` ADD CONSTRAINT `lyfind_desk_holds_report_id_fk` FOREIGN KEY (`report_id`) REFERENCES `lyfind_lost_reports` (`id`);
ALTER TABLE `lyfind_desk_holds` ADD CONSTRAINT `lyfind_desk_holds_photo_id_fk` FOREIGN KEY (`photo_id`) REFERENCES `lyfind_uploads` (`id`);
ALTER TABLE `lyfind_desk_holds` ADD CONSTRAINT `lyfind_desk_holds_staff_id_fk` FOREIGN KEY (`staff_id`) REFERENCES `lyfind_users` (`id`);
ALTER TABLE `lyfind_submission_receipts` ADD CONSTRAINT `lyfind_submission_receipts_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `lyfind_users` (`id`);

-- Workflow & Audit Integrity Triggers
DELIMITER //
CREATE TRIGGER `lyfind_audit_no_update`
BEFORE UPDATE ON `lyfind_audit_logs`
FOR EACH ROW
BEGIN
  IF TRUE THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Audit logs are append-only';
  END IF;
END //
CREATE TRIGGER `lyfind_audit_no_delete`
BEFORE DELETE ON `lyfind_audit_logs`
FOR EACH ROW
BEGIN
  IF TRUE THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Audit logs are append-only';
  END IF;
END //
CREATE TRIGGER `lyfind_item_status_guard`
BEFORE UPDATE ON `lyfind_items`
FOR EACH ROW
BEGIN
  IF NEW.status != OLD.status AND NOT (
 (OLD.status='available' AND NEW.status IN ('under_verification','unclaimed')) OR
 (OLD.status='under_verification' AND NEW.status IN ('available','released'))) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Invalid item status transition';
  END IF;
END //
CREATE TRIGGER `lyfind_claim_status_guard`
BEFORE UPDATE ON `lyfind_claims`
FOR EACH ROW
BEGIN
  IF NEW.status != OLD.status AND NOT (
 (OLD.status='step1_pending' AND NEW.status IN ('step2_pending','information_required','rejected','canceled')) OR
 (OLD.status='information_required' AND NEW.status IN ('step1_pending','rejected','canceled')) OR
 (OLD.status='step2_pending' AND NEW.status IN ('verified','rejected','canceled')) OR
 (OLD.status='verified' AND NEW.status IN ('approved','rejected','canceled')) OR
 (OLD.status='approved' AND NEW.status IN ('released','canceled'))) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Invalid claim status transition';
  END IF;
END //
CREATE TRIGGER `lyfind_approval_guard`
BEFORE UPDATE ON `lyfind_claims`
FOR EACH ROW
BEGIN
  IF NEW.status IN ('verified','approved','released') AND
 (NEW.in_person_consent != 1 OR NEW.consent_at IS NULL OR NEW.online_verified_by IS NULL OR
 (NEW.status IN ('approved','released') AND (NEW.in_person_verified_by IS NULL OR NEW.claimant_photo IS NULL OR NEW.id_photo IS NULL OR NEW.signature IS NULL))) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Verification consent and evidence are required';
  END IF;
END //
DELIMITER ;

-- Operational Read-Only Views
CREATE OR REPLACE VIEW `lyfind_vw_available_items` AS
SELECT i.id AS item_id, i.found_report_id, i.category, i.description, i.color, i.brand, i.place, i.date_found, i.received_at, i.unclaimed_after_days, u.email AS recorded_by_email, p.path AS photo_path FROM `lyfind_items` i JOIN `lyfind_users` u ON i.recorded_by = u.id LEFT JOIN `lyfind_uploads` p ON i.photo_id = p.id WHERE i.status = 'available';

CREATE OR REPLACE VIEW `lyfind_vw_open_lost_reports` AS
SELECT r.id AS report_id, r.owner_id, u.email AS owner_email, u.role AS owner_role, r.category, r.description, r.color, r.brand, r.place, r.date_lost, r.time_lost, r.flagged, r.created_at FROM `lyfind_lost_reports` r JOIN `lyfind_users` u ON r.owner_id = u.id WHERE r.status = 'open' AND r.hidden = 0;

CREATE OR REPLACE VIEW `lyfind_vw_active_claims` AS
SELECT c.id AS claim_id, c.status AS claim_status, c.claimant_id, u.email AS claimant_email, c.item_id, i.category AS item_category, i.description AS item_description, i.status AS item_status, c.report_id, r.place AS report_place, c.flagged, c.created_at FROM `lyfind_claims` c JOIN `lyfind_users` u ON c.claimant_id = u.id JOIN `lyfind_items` i ON c.item_id = i.id JOIN `lyfind_lost_reports` r ON c.report_id = r.id WHERE c.status IN ('step1_pending','information_required','step2_pending','verified','approved');

CREATE OR REPLACE VIEW `lyfind_vw_pending_matches` AS
SELECT m.id AS match_id, m.report_id, m.item_id, m.score, m.level, m.method, r.category AS report_category, r.place AS report_place, i.category AS item_category, i.place AS item_place, m.created_at FROM `lyfind_matches` m JOIN `lyfind_lost_reports` r ON m.report_id = r.id JOIN `lyfind_items` i ON m.item_id = i.id WHERE m.status = 'suggested';
