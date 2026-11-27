-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Nov 27, 2026 at 12:04 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `messaging_platform`
--

-- --------------------------------------------------------

--
-- Table structure for table `messages`
--

CREATE TABLE `messages` (
  `id` varchar(100) NOT NULL,
  `tenant_id` varchar(100) NOT NULL,
  `conversation_id` varchar(100) NOT NULL,
  `recipient` varchar(30) NOT NULL,
  `text` varchar(5000) NOT NULL,
  `status` enum('QUEUED','SENT','DELIVERED','READ','FAILED') NOT NULL DEFAULT 'QUEUED',
  `created_at` datetime(6) NOT NULL,
  `sent_at` datetime(6) DEFAULT NULL,
  `delivered_at` datetime(6) DEFAULT NULL,
  `read_at` datetime(6) DEFAULT NULL,
  `failed_at` datetime(6) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `messages`
--

INSERT INTO `messages` (`id`, `tenant_id`, `conversation_id`, `recipient`, `text`, `status`, `created_at`, `sent_at`, `delivered_at`, `read_at`, `failed_at`) VALUES
('msg_24ddcd53-a263-4f76-8bc9-125f9442625a', 'tenant-a', 'conv-100', '+919876543210', 'Your Order has shipped', 'READ', '2026-11-27 05:37:11.929886', '2026-11-27 08:30:00.000000', '2026-11-27 08:35:00.000000', '2026-11-27 08:40:00.000000', NULL),
('msg_45264765-7732-4e12-b86a-55964774a5cd', 'tenant-a', 'conv-100', '+919876543210', 'Your OTP is 123456', 'FAILED', '2026-11-27 06:39:46.470376', NULL, NULL, NULL, '2026-11-27 09:00:00.000000'),
('msg_45d449c9-cdbd-4a83-abb5-31ab752f9b95', 'tenant-a', 'conv-200', '+919876543210', 'Production server testing', 'SENT', '2026-11-27 10:24:12.439385', '2026-11-27 10:30:00.000000', NULL, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `provider_events`
--

CREATE TABLE `provider_events` (
  `id` varchar(100) NOT NULL,
  `event_id` varchar(150) NOT NULL,
  `message_id` varchar(100) NOT NULL,
  `status` enum('SENT','DELIVERED','READ','FAILED') NOT NULL,
  `occurred_at` datetime(6) NOT NULL,
  `created_at` datetime(6) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `provider_events`
--

INSERT INTO `provider_events` (`id`, `event_id`, `message_id`, `status`, `occurred_at`, `created_at`) VALUES
('pev_13e176d8-52c5-4d2f-8015-8ff50ebb394c', 'evt-004', 'msg_24ddcd53-a263-4f76-8bc9-125f9442625a', 'SENT', '2026-11-27 08:32:00.000000', '2026-11-27 06:35:24.287016'),
('pev_1ed8bea9-c514-476d-ad9d-a404129aa6bf', 'evt-002', 'msg_24ddcd53-a263-4f76-8bc9-125f9442625a', 'DELIVERED', '2026-11-27 08:35:00.000000', '2026-11-27 06:32:07.932253'),
('pev_8e971744-1dc2-4fea-ac4d-5eda6240de55', 'evt-production-001', 'msg_45d449c9-cdbd-4a83-abb5-31ab752f9b95', 'SENT', '2026-11-27 10:30:00.000000', '2026-11-27 10:25:05.833238'),
('pev_c3f443a9-9d5c-43d8-abb4-629eacfd00b3', 'evt-005', 'msg_45264765-7732-4e12-b86a-55964774a5cd', 'FAILED', '2026-11-27 09:00:00.000000', '2026-11-27 06:40:40.879177'),
('pev_e52f46f7-b3b5-4377-bf55-d6ba989676cd', 'evt-003', 'msg_24ddcd53-a263-4f76-8bc9-125f9442625a', 'READ', '2026-11-27 08:40:00.000000', '2026-11-27 06:33:46.807660'),
('pev_eb588bc3-623f-4228-b8aa-eb45958030ba', 'evt-001', 'msg_24ddcd53-a263-4f76-8bc9-125f9442625a', 'SENT', '2026-11-27 08:30:00.000000', '2026-11-27 06:25:57.972811');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `messages`
--
ALTER TABLE `messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_messages_tenant_conversation_created` (`tenant_id`,`conversation_id`,`created_at`,`id`),
  ADD KEY `idx_messages_tenant_id` (`tenant_id`,`id`);

--
-- Indexes for table `provider_events`
--
ALTER TABLE `provider_events`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_provider_events_event_id` (`event_id`),
  ADD KEY `idx_provider_events_message` (`message_id`);

--
-- Constraints for dumped tables
--

--
-- Constraints for table `provider_events`
--
ALTER TABLE `provider_events`
  ADD CONSTRAINT `fk_provider_events_message` FOREIGN KEY (`message_id`) REFERENCES `messages` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
