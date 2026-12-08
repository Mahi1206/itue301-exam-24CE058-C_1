const EventEmitter = require('node:events');

class AppointmentEvents extends EventEmitter {}

// Export a single shared EventEmitter instance
module.exports = new AppointmentEvents();
