import frappe # type: ignore
from frappe.utils import now # type: ignore
import pika
import json

@frappe.whitelist()
def event_login(event_name, username, pin):
    username = username.strip().lower()
    pin = str(pin).strip()

    events = frappe.get_all(
        "Event Manager Doc",
        filters={"event_name": event_name},
        fields=["name", "event_name", "end_time"]
    )
    if not events:
        return {"status": "error", "message": "Event not found"}

    doc = frappe.get_doc("Event Manager Doc", events[0].name)

    user_name = None
    next_page = None

    for sp in doc.speaker_table:
        if sp.speaker_email.strip().lower() == username and str(sp.pin_s) == pin:
            user_name = sp.speaker_name
            next_page = "speaker-live"
            break

    if not next_page:
        for at in doc.attender_table:
            if at.attender_email.strip().lower() == username and str(at.pin_a) == pin:
                user_name = at.attender_name
                next_page = "attender-live"
                break

    if not next_page:
        return {"status": "error", "message": "Invalid username or PIN"}

    return {
        "status": "success",
        "name": user_name,
        "event_name": doc.event_name,
        "end_time": doc.end_time,
        "docname": doc.name,
        "next_page": next_page
    }


@frappe.whitelist()
def send_live_message(docname, message, user_type="speaker"):
    
    try:
        connection = pika.BlockingConnection(pika.ConnectionParameters('localhost'))
        channel = connection.channel()

        queue_name = 'event_messages'
        channel.queue_declare(queue=queue_name, durable=True)

        payload = {
            "docname": docname,
            "sender": user_type,
            "message": message,
            "timestamp": str(now())
        }

        channel.basic_publish(
            exchange='',
            routing_key=queue_name,
            body=json.dumps(payload),
            properties=pika.BasicProperties(
                delivery_mode=2,  #
            ))
        
        connection.close()

        return {
            "status": "success",
            "message": "Message queued",
            "timestamp": str(now())
        }

    except Exception as e:
        frappe.log_error(f"RabbitMQ Error: {str(e)}")
        return {
            "status": "error", 
            "message": str(e)
        }





