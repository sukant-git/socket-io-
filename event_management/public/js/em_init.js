if (!window.frappe) window.frappe = {};
if (!window.frappe.event_management) window.frappe.event_management = {};

console.log("EM Initializer Loaded");

window.frappe.event_management.get_socket = function () {
    if (typeof io === 'undefined') {
        console.error("Socket.io library (io) not found!");
        return null;
    }
    if (!window.frappe.event_management._socket) {
        const socketUrl = `${window.location.protocol}//${window.location.hostname}:3000`;
        window.frappe.event_management._socket = io(socketUrl);
    }
    return window.frappe.event_management._socket;
};

window.frappe.event_management.SetVueGlobals = function (app) {
    if (app && app.config && app.config.globalProperties) {
        app.config.globalProperties.__ = window.__;
        app.config.globalProperties.frappe = window.frappe;
    }
};

window.get_event_socket = window.frappe.event_management.get_socket;
