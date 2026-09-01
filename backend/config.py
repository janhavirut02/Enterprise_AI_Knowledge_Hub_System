import pymysql

def get_db_connection():
    return pymysql.connect(
        host="localhost",
        user="root",
        password="Power@123",
        database="enterprise_ai_hub",
        cursorclass=pymysql.cursors.DictCursor
    )