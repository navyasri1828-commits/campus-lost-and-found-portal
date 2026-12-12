# %%
# This Python 3 environment comes with many helpful analytics libraries installed
# It is defined by the kaggle/python Docker image: https://github.com/kaggle/docker-python
# For example, here's several helpful packages to load

import numpy as np # linear algebra
import pandas as pd # data processing, CSV file I/O (e.g. pd.read_csv)

# Input data files are available in the read-only "../input/" directory
# For example, running this (by clicking run or pressing Shift+Enter) will list all files under the input directory

import os
for dirname, _, filenames in os.walk('/kaggle/input'):
    for filename in filenames:
        print(os.path.join(dirname, filename))

# You can write up to 20GB to the current directory (/kaggle/working/) that gets preserved as output when you create a version using "Save & Run All"
# You can also write temporary files to /kaggle/temp/, but they won't be saved outside of the current session

# Use the kagglehub client library to attach Kaggle resources like competitions, datasets, and models to your session
# Learn more about kagglehub: https://github.com/Kaggle/kagglehub/blob/main/README.md

import kagglehub
# kagglehub.dataset_download('<owner>/<dataset-slug>')

# %% [markdown]
# ### 1. Data Understanding and Exploration
# 
# Let's first import the required libraries and have a look at the dataset and understand the size, attribute names etc.

# %%
import numpy as np
import pandas as pd

import matplotlib.pyplot as plt
import seaborn as sns

##%matplotlib inline

##sns.set_theme(style="whitegrid")

# %%
df = pd.read_csv("/kaggle/input/datasets/hellbuoy/car-price-prediction/CarPrice_Assignment.csv")

# %%
df.head()

# %%
df.shape

# %%
# Summary of the dataset: 205 rows, 26 columns, no null values
df.info()

# %%
df.describe()

# %%
df.isnull().sum()

# %% [markdown]
# ### Understanding the Data Dictionary
# 
# The data dictionary contains the meaning of various attributes; some non-obvious ones are:

# %%
# Symboling: -2 (least risky) to +3 most risky
# Most cars are 0,1,2
df['symboling'].astype('category').value_counts()

# %%
# Aspiration: An (internal combustion) engine property showing whether the oxygen intake is standard (through atmospheric
# pressure) or through turbocharging (pressurised oxygen intake)

df['aspiration'].astype('category').value_counts()

# %%
# Drivewheel: frontwheel, rarewheel or four-wheel drive
df['drivewheel'].astype('category').value_counts()

# %%
# Wheelbase: distance between centre of front and rarewheels
sns.scatterplot(x='wheelbase', y='price', data=df)

# %%
# Curbweight: weight of car without occupants or baggage
sns.distplot(df['curbweight'])
plt.show()

# %%
# Stroke: volume of the engine (the distance traveled by the piston in each cycle)
sns.distplot(df['stroke'])
plt.show()

# %%
# Compression ration: ration of volume of compression chamber at largest capacity to least capacity
sns.distplot(df['compressionratio'])
plt.show()

# %%
# Target variable: price of car
sns.distplot(df['price'])
plt.show()

# %% [markdown]
# #### Data Exploration
# 
# To perform linear regression, the (numeric) target variable should be linearly related to *at least one another numeric variable*. Let's see whether that's true in this case.
# 
# 
# We'll first subset the list of all (independent) numeric variables, and then make a **pairwise plot**.

# %%
# All numeric (float and int) variables in the dataset
df_numeric = df.select_dtypes(include=['float64', 'int64'])
df_numeric.head()

# %% [markdown]
# \Here, as you might notice, `car_ID` isn't of any use to building a linear regression model. Hence, we drop it.

# %%
# Dropping car_ID
df_numeric = df_numeric.drop(['car_ID'], axis=1)
df_numeric.head()

# %%
# Pairwise scatter plot

plt.figure(figsize=(20, 10))
sns.pairplot(df_numeric)
plt.show()

# %% [markdown]
# This is quite hard to read, and we can rather plot correlations between variables. Also, a heatmap is pretty useful to visualise multiple correlations in one plot.

# %%
# Correlation matrix
cor = df_numeric.corr()
cor

# %%
# Figure size
plt.figure(figsize=(16,8))

# Heatmap
sns.heatmap(cor, cmap="YlGnBu", annot=True)
plt.show()

# %% [markdown]
# The heatmap shows some useful insights:
# 
# Correlation of price with independent variables:
# - Price is highly (positively) correlated with wheelbase, carlength, carwidth, curbweight, enginesize, horsepower (notice how all of these variables represent the size/weight/engine power of the car)
# 
# - Price is negatively correlated to ```citympg``` and ```highwaympg``` (-0.70 approximately). This suggest that cars having high mileage may fall in the 'economy' cars category, and are priced lower (think Maruti Alto/Swift type of cars, which are designed to be affordable by the middle class, who value mileage more than horsepower/size of car etc.)
# 
# Correlation among independent variables:
# - Many independent variables are highly correlated (look at the top-left part of matrix): wheelbase, carlength, curbweight, enginesize etc. are all measures of 'size/weight', and are positively correlated
# 
# 
# Thus, while building the model, we'll have to pay attention to multicollinearity.

# %% [markdown]
# ## 2. Data Cleaning
# 
# Let's now conduct some data cleaning steps.
# 
# We've seen that there are no missing values in the dataset. We've also seen that variables are in the correct format.

# %% [markdown]
# *Next*, we need to extract the company name from the column `CarName`.

# %%
# CarName: first few entries
df['CarName'][:30]

# %% [markdown]
# Notice that the car name is what occurs before a space, e.g. alfa-romero, audi, chevrolet, dodge, bmx etc.
# 
# 
# Thus, we need to simply extract the string before a space. Let's see how we can do that.

# %%
# Extracting carname

# Method: str.split() by space
carnames = df['CarName'].apply(lambda x: x.split(" ")[0])
carnames[:30]

# %%
# Method 2: Use regular expressions (Note: This hasn't been included in the module and thus, it is not expected that you use this method.
## This is just for you to learn a new method)

import re

# regex: any alphanumeric sequence before a space, may contain a hyphen
p = re.compile(r'\w+-?\w+')
carnames = df['CarName'].apply(lambda x: re.findall(p, x)[0])
print(carnames)

# %% [markdown]
# Let's create a new column to store the company name and check whether it looks okay.

# %%
# Create a new column named car_company
df['car_company'] = df['CarName'].apply(lambda x: re.findall(p, x)[0])

# %%
# Look at all values since this column will be used as a categorical variable
df['car_company'].astype('category').value_counts()

# %% [markdown]
# Notice that **some car-company names are misspelled** - vw and vokswagen should be volkswagen, porcshce should be porsche, toyouta should be toyota, Nissan should be nissan, maxda should be mazda etc.
# 
# This is a data quality issue, let's solve it.

# %%
# Replacing the misspelled car_company names

# volkswagen
df.loc[(df['car_company'] == "vw") | (df['car_company'] == "vokswagen"), 'car_company'] = 'volkswagen'

# porsche
df.loc[df['car_company'] == "porcshce", 'car_company'] = 'porsche'

# toyota
df.loc[df['car_company'] == "toyouta", 'car_company'] = 'toyota'

# nissan
df.loc[df['car_company'] == "Nissan", 'car_company'] = 'nissan'

# mazda
df.loc[df['car_company'] == "maxda", 'car_company'] = 'mazda'

# %%
df['car_company'].astype('category').value_counts()

# %% [markdown]
# The ```car_company``` variable looks okay now. Let's now drop the car name variable.

# %%
# Drop carname variable
df = df.drop('CarName', axis=1)

# %%
df.info()

# %%

# Let's check for any outliers
df.describe()

# %% [markdown]
# Notice that two of the variables - `doornumber` and `cylindernumber` are numeric types with the numbers written as words. Let's map these to actual numbers to avoid too many dummy variable creations ahead.
# 
# Note that you can also treat them as categorical variables (these two and also, `symboling`) and create dummy variables for them. It's upto you.

# %%
# Checking the different levels of 'cylindernumber'
df['cylindernumber'].astype('category').value_counts()

# %%
# Checking the different levels of 'doornumber'
df['doornumber'].astype('category').value_counts()

# %%
# A function to map the categorical levels to actual numbers. You can see the categorical levels above and use them for mapping.
def num_map(x):
    return x.map({'two': 2, "three": 3, "four": 4, "five": 5, "six": 6, "eight": 8, "twelve": 12})

# Applying the function to the two columns
df[['cylindernumber', 'doornumber']] = df[['cylindernumber', 'doornumber']].apply(num_map)

# %% [markdown]
# Let's now create dummy variables for the categorical variables

# %%
# Subset all categorical variables
df_categorical = df.select_dtypes(include=['object'])
df_categorical.head()

# %%
# Convert into dummies
df_dummies = pd.get_dummies(df_categorical, drop_first=True)
df_dummies.head()

#df_dummies = pd.get_dummies(cars_categorical, drop_first=True,dtype=int)

#df_dummies.head()

# %%
# Drop categorical variable columns
df = df.drop(list(cars_categorical.columns), axis=1)

# %%
# Concatenate dummy variables with X
df = pd.concat([df, df_dummies], axis=1)

# %%
# Let's check the first few rows
df.head()

# %% [markdown]
# Notice that the car_ID column is still there. We had dropped it from the 'cars_numeric' dataframe but not from the original. Let's drop it now.

# %%
# Drop the 'car_ID' column
df.drop('car_ID', axis = 1, inplace = True)

# %% [markdown]
# ### Scaling
# 
# Now that we have done the test-train split, we need to scale the variables for better interpretability. But we only need the scale the numeric columns and not the dummy variables. Let's take a look at the list of numeric variables we had created in the beginning. Also, the scaling has to be done only on the train dataset as you don't want it to learn anything from the test data.

# %%
df_numeric.columns

# %%
# Import the StandardScaler()
from sklearn.preprocessing import StandardScaler

# Create a scaling object
scaler = StandardScaler()

# Create a list of the variables that you need to scale
varlist = ['symboling', 'wheelbase', 'carlength', 'carwidth', 'carheight','curbweight', 'enginesize', 'boreratio', 'stroke',
           'compressionratio','horsepower', 'peakrpm', 'citympg', 'highwaympg', 'doornumber', 'cylindernumber', 'price']

# Scale these variables using 'fit_transform'
df[varlist] = scaler.fit_transform(df[varlist])

# %%
# Let's take a look at the train dataframe now
df.head()

# %%
df.describe()

# %%
df["volume"]=df.apply(lambda x: x["carlength"]*x["carheight"]*x["carwidth"],axis=1)
df

# %%
from statsmodels.stats.outliers_influence import variance_inflation_factor
X = df[["carlength", "carheight", "carwidth", "volume"]]
vif = pd.DataFrame()

vif["Feature"] = X.columns
vif["VIF"] = [
    variance_inflation_factor(X.values, i)
    for i in range(X.shape[1])
]

print(vif)

# %%
df[["volume","price"]].corr()

# %%
df[["volume","carlength"]].corr()

# %%
df[["carlength","price"]].corr()

# %%
df.drop(columns=["carlength","carwidth","carheight"],axis=1)

# %%
df["hp_per_engine"] = df.apply(lambda x: x["horsepower"]/x["enginesize"],axis=1)
df

# %%
df[["enginesize", "horsepower", "price"]].corr()

# %%
X = df[["enginesize", "horsepower"]]

vif = pd.DataFrame()
vif["Feature"] = X.columns
vif["VIF"] = [
    variance_inflation_factor(X.values, i)
    for i in range(X.shape[1])
]

print(vif)

# %%
df.drop(columns=["enginesize","horsepower"],axis=1)
df


