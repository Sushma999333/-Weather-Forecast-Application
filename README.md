

\# Weather Forecast Application



A web-based Weather Forecast Application built using Python, Django, Django REST Framework, HTML, CSS, and JavaScript. It provides real-time weather information and a 5-day forecast using the OpenWeather API.



\## Features



\- Search weather by city, town, or village.

\- Location autocomplete suggestions.

\- Get weather using your current GPS location.

\- Display current temperature and weather conditions.

\- View feels-like temperature, humidity, and wind speed.

\- 5-day weather forecast.

\- Recent search history using browser local storage.

\- Responsive user interface.
## Application Screenshots

### Current Weather

![Weather Application](screenshots/weather-app.png)

### Weather Forecast

![5-Day Weather Forecast](screenshots/weather-forecast.png)


\## Technologies Used



\*\*Backend:\*\* Python, Django, Django REST Framework



\*\*Frontend:\*\* HTML, CSS, JavaScript



\*\*APIs:\*\* OpenWeather API, OpenStreetMap Nominatim



\*\*Tools:\*\* VS Code, Git, GitHub



\## Project Structure



```text

Weather-Forecast-Application/

│

├── config/

├── weather/

├── frontend/

│   ├── index.html

│   ├── style.css

│   └── script.js

├── .gitignore

├── manage.py

└── README.md

```



\## Installation and Setup



1\. Clone the repository:



```bash

git clone https://github.com/Sushma999333/-Weather-Forecast-Application.git

```



2\. Navigate to the project folder:



```bash

cd -Weather-Forecast-Application

```



3\. Create a virtual environment:



```bash

python -m venv venv

```



4\. Activate the virtual environment:



```bash

venv\\Scripts\\activate

```



5\. Install the required packages:



```bash

pip install django djangorestframework requests python-dotenv django-cors-headers

```



6\. Create a `.env` file in the project root and add your OpenWeather API key:



```text

OPENWEATHER\_API\_KEY=your\_api\_key\_here

```



7\. Start the Django development server:



```bash

python manage.py runserver

```



8\. Open the frontend `index.html` file using VS Code Live Server.



\## API Endpoints



| Endpoint | Description |

|---|---|

| `/api/` | Welcome message |

| `/api/weather/` | Current weather |

| `/api/forecast/` | 5-day forecast |

| `/api/suggestions/` | Location autocomplete |



\## Author



\*\*Sushma Palakollu\*\*



GitHub: \[Sushma999333](https://github.com/Sushma999333)



