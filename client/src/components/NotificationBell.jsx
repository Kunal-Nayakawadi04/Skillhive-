import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import newRequest from "../utils/newRequest";
import { FaBell } from "react-icons/fa";
import "./NotificationBell.scss";

const NotificationBell = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: notifications } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const token = localStorage.getItem("currentUser");
      if (!token) return [];
      
      const response = await newRequest.get("/notifications/all", {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    },
    refetchInterval: 30000,
  });

  const unreadCount = notifications?.filter(n => !n.isRead).length || 0;

  // Mutation to mark notification as read
  const markAsReadMutation = useMutation({
    mutationFn: (id) => {
      const token = localStorage.getItem("currentUser");
      return newRequest.put(`/notifications/${id}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["notifications"]);
    },
  });

  // Function to handle notification click
  const handleNotificationClick = (notification) => {
    // Mark as read if unread
    if (!notification.isRead) {
      markAsReadMutation.mutate(notification._id);
    }

    // Navigate based on notification type
    switch (notification.type) {
      case 'bid_request':
        // For sellers: go to the gig page to see the bid
        // For buyers: go to orders page to see their bids
        const currentUser = JSON.parse(localStorage.getItem("currentUser"));
        if (currentUser?.isSeller) {
          navigate(`/gig/${notification.gigId}`);
        } else {
          navigate('/orders');
        }
        break;
      case 'order_update':
        // Navigate to orders page for order-related notifications
        navigate('/orders');
        break;
      case 'message':
        // Navigate to messages if implemented
        navigate('/messages');
        break;
      default:
        // Default to gig page if gigId exists
        if (notification.gigId) {
          navigate(`/gig/${notification.gigId}`);
        }
        break;
    }

    // Close the dropdown
    setIsOpen(false);
  };

  return (
    <div className="notification-bell">
      <div 
        className="bell-icon" 
        onClick={() => setIsOpen(!isOpen)}
      >
        <FaBell />
        {unreadCount > 0 && (
          <span className="notification-count">{unreadCount}</span>
        )}
      </div>
      
      {isOpen && (
        <div className="notification-dropdown">
          {notifications?.length > 0 ? (
            notifications.map((notification) => (
              <div 
                key={notification._id}
                className={`notification-item ${!notification.isRead ? 'unread' : ''} clickable`}
                onClick={() => handleNotificationClick(notification)}
                title="Click to view"
              >
                <p>{notification.message}</p>
                <small>{new Date(notification.createdAt).toLocaleString()}</small>
                {!notification.isRead && <div className="unread-indicator"></div>}
              </div>
            ))
          ) : (
            <div className="no-notifications">No new notifications</div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell; 